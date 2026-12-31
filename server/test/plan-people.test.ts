/** How many people fit: counted when inviting, and again when joining. Nobody who is in is ever put out. */
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { WORKSPACE_FULL } from "@buildflow/shared";
import { daysPass, mainOf, newApp, newWorkspace, visitor, withPayments, type App } from "./support/planWorkspace.js";

let payments: Awaited<ReturnType<typeof withPayments>>;
let app: App;
beforeAll(async () => {
  payments = await withPayments();
  app = await newApp();
  payments.connect(app);
});
afterAll(() => payments.restore());

const accept = (token: string) =>
  visitor(app).post("/api/auth/invite/accept").send({ token, name: "Late Larry", password: "Roller-Tack-2026", acceptTerms: true });

describe("on Free", () => {
  it("holds five, open invites included, and says so before anybody types an address", async () => {
    const mine = await newWorkspace(app, { plan: "free" });
    await daysPass(app, mine.orgId, 15);
    await mine.join();
    await mine.join();
    const team = await mine.owner.get("/api/team").expect(200);
    expect(team.body.people).toMatchObject({ used: 3, invited: 0, limit: 5, room: 2, full: false, why: null });

    // three at once: the first two go out, the third is told why not
    const sent = await mine.owner
      .post("/api/team/invites")
      .send({ invites: ["a", "b", "c"].map((name) => ({ email: `${name}@crew.example` })) })
      .expect(201);
    expect(sent.body.results.map((row: { status: string }) => row.status === "skipped")).toEqual([false, false, true]);
    expect(sent.body.results[2].reason).toContain("up to 5 people");
    const full = (await mine.owner.get("/api/team").expect(200)).body.people;
    expect(full).toMatchObject({ used: 3, invited: 2, room: 0, full: false });
    expect(full.why).toContain("Open invites hold a place too");

    // the same address again only replaces its own invite
    const again = await mine.owner
      .post("/api/team/invites")
      .send({ invites: [{ email: "a@crew.example" }] })
      .expect(201);
    expect(again.body.results[0].status).not.toBe("skipped");
    // taking one back makes room for another
    const invites = again.body.invites as Array<{ id: string }>;
    await mine.owner.delete(`/api/team/invites/${invites[0].id}`).expect(204);
    expect((await mine.owner.get("/api/team").expect(200)).body.people.room).toBe(1);
  });

  it("keeps everybody who came during the free days, lets nobody more in, and leaves their data alone", async () => {
    const mine = await newWorkspace(app, { plan: "free" });
    const crew = [];
    for (let i = 0; i < 6; i += 1) crew.push(await mine.join());
    const waiting = mine.invite("larry@crew.example");
    await daysPass(app, mine.orgId, 13.9);
    // on the last free day there is still no limit
    expect((await mine.standing()).people).toMatchObject({ used: 7, limit: null, full: false });
    await daysPass(app, mine.orgId, 1);
    expect((await mine.standing()).people).toMatchObject({ used: 7, limit: 5, room: 0, full: true });

    // all seven still work, the last one who came too
    for (const person of crew) expect((await person.get("/api/bootstrap")).status).toBe(200);
    expect(mainOf(app).accountsForOrg(mine.orgId)).toHaveLength(7);

    // an invite from before is told on its page, refused at the door, and still good once there is room
    expect((await request(app).get(`/api/auth/invite/${waiting}`).expect(200)).body.full).toBe(true);
    const refused = await accept(waiting).expect(409);
    expect(refused.body.code).toBe(WORKSPACE_FULL);
    expect(refused.body.error).toContain("Ask the person who invited you");
    const team = (await mine.owner.get("/api/team").expect(200)).body;
    const logins = team.users.filter((user: { permission: string | null }) => user.permission === "member");
    for (const user of logins.slice(0, 3)) await mine.owner.delete(`/api/team/users/${user.id}`);
    expect((await mine.standing()).people).toMatchObject({ used: 4, full: false });
    await accept(waiting).expect(201);
    expect((await mine.standing()).people.used).toBe(5);
  });
});

describe("without a plan, and on a paid one", () => {
  it("lets nobody join a workspace that waits for a plan", async () => {
    const mine = await newWorkspace(app);
    const waiting = mine.invite("early@crew.example");
    await daysPass(app, mine.orgId, 15);
    expect((await accept(waiting).expect(409)).body.error).toContain("no plan at the moment");
    await mine.owner.post("/api/billing/pick").send({ want: "free" }).expect(200);
    await accept(waiting).expect(201);
  });

  it("holds as many as are paid for, and can't be bought for fewer than are in", async () => {
    const mine = await newWorkspace(app);
    await mine.join();
    await mine.join();
    await daysPass(app, mine.orgId, 15);
    await mine.owner.post("/api/billing/pick").send({ want: "pro", people: 1 }).expect(200);
    const session = [...payments.service.sessions.values()].at(-1)!;
    expect(session.line).toMatchObject({ quantity: 3, least: 3 });
    session.line.quantity = 4;
    await payments.service.pay(session.id);
    expect((await mine.standing()).people).toMatchObject({ used: 3, limit: 4, room: 1, full: false });
    await mine.join();
    const full = (await mine.standing()).people;
    expect(full).toMatchObject({ used: 4, room: 0, full: true });
    expect(full.why).toBe("Pro is paid for 4 people. More can be added in Settings, Billing.");
  });
});
