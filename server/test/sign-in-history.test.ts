/** Signing in and the history of changes, put together: what the Owner reads about it, and what is never in it. */
import request from "supertest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { codeAt, fromBase32, stepAt } from "../src/features/sign-in/codes.js";
import { historyWorkspace } from "./support/historyWorkspace.js";

const MAC_CHROME = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36";
const EMAIL = "dana@asphaltco.com";
const PASSWORD = "Roller-Tack-2026";
const NEXT_PASSWORD = "another long sentence 7";

beforeEach(() => {
  process.env.BUILDFLOW_SECRET = "a test secret, not a real one";
});
afterEach(() => {
  vi.useRealTimers();
  delete process.env.BUILDFLOW_SECRET;
});

const phone = (key: string) => codeAt(fromBase32(key), stepAt(Date.now()));

describe("the history of a workspace", () => {
  it("tells who signed in and on what, and that a password or the second step changed", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    const { app, main, own, owner, ownerId, history } = await historyWorkspace();
    const titles = async () => (await history(owner, "?kind=people")).lines.map((line) => line.title);
    // signing up isn't told twice
    expect(await titles()).not.toContain("Signed in");

    const desk = request.agent(app).set("User-Agent", MAC_CHROME);
    await desk.post("/api/auth/login").send({ email: EMAIL, password: PASSWORD }).expect(200);
    expect((await history(owner, "?kind=people")).lines[0]).toMatchObject({
      title: "Signed in",
      by: { id: ownerId, name: "Dana Brooks" },
      also: ["Chrome on a Mac"],
      undo: { state: "cannot" }
    });

    const { key } = (await desk.post("/api/me/security/two-step/start").send({ proof: PASSWORD }).expect(200)).body;
    const { backupCodes } = (
      await desk
        .post("/api/me/security/two-step/confirm")
        .send({ code: phone(key) })
        .expect(200)
    ).body;
    vi.setSystemTime(Date.now() + 30_000);
    await desk.post("/api/me/security/password").send({ proof: PASSWORD, password: NEXT_PASSWORD }).expect(200);
    // changing it signed the first browser out, so from here on the desk reads
    const read = async () => (await history(desk, "?kind=people")).lines.map((line) => line.title);
    expect((await read()).slice(0, 2)).toEqual(["Changed their password", "Turned on two-step sign-in"]);

    const other = request.agent(app);
    await other.post("/api/auth/login").send({ email: EMAIL, password: NEXT_PASSWORD });
    await other.post("/api/auth/second-step").send({ code: backupCodes[0] }).expect(200);
    expect((await read()).slice(0, 2).sort()).toEqual(["Signed in", "Used a spare code to sign in"]);

    const kept = [main, await own()].map((store) => JSON.stringify(store.all("SELECT * FROM history"))).join();
    for (const secret of [key, PASSWORD, NEXT_PASSWORD, ...backupCodes]) expect(kept).not.toContain(secret);
  });

  it("says once that somebody joined, and nothing about the shared demo", async () => {
    const { app, main, history, join } = await historyWorkspace();
    await join("member", "Luis Ortega");
    const about = (await history()).lines.filter((line) => /Luis/.test(line.title) || line.by?.name === "Luis Ortega");
    expect(about.map((line) => line.title)).not.toContain("Signed in");
    expect(about).toHaveLength(1);

    await request(app).post("/api/auth/demo").send({}).expect(200);
    // everybody who looks at the demo uses that one login, so a line for each of them would bury everything else
    expect(main.all<{ what: string }>("SELECT what FROM history").filter(({ what }) => /igned/.test(what))).toEqual([]);
  });

  it("names the person who signs up, not the demo their browser was in before", async () => {
    const { app, main, orgId, invite, history } = await historyWorkspace();
    // the public pages open the shared demo for every visitor
    const visitor = async () => {
      const agent = request.agent(app);
      await agent.post("/api/auth/demo").send({}).expect(200);
      return agent;
    };
    const kim = await visitor();
    const signedUp = await kim
      .post("/api/auth/signup")
      .send({ email: "kim@summit.example", password: PASSWORD, name: "Kim Summit", orgName: "Summit Concrete", acceptTerms: true })
      .expect(201);
    expect((await history(kim)).lines.map(({ title, by }) => [title, by])).toEqual([
      ["Created the workspace Summit Concrete", { id: signedUp.body.account.id, name: "Kim Summit" }]
    ]);

    const { token } = main.refreshInvite((await invite("luis@asphaltco.com", "member")).id, orgId, 60_000)!;
    const luis = await visitor();
    const joined = await luis
      .post("/api/auth/invite/accept")
      .send({ token, name: "Luis Ortega", password: "Paver-Screed-2026", acceptTerms: true })
      .expect(201);
    const [last] = (await history()).lines;
    expect(last).toMatchObject({ title: "Joined the workspace as a Member", by: { id: joined.body.account.id, name: "Luis Ortega" } });
  });

  it("keeps two servers in one process apart", async () => {
    const first = await historyWorkspace();
    const second = await historyWorkspace();
    await request.agent(first.app).post("/api/auth/login").send({ email: EMAIL, password: PASSWORD }).expect(200);
    const signedIn = async (one: typeof first) => (await one.history()).lines.filter((line) => line.title === "Signed in").length;
    expect([await signedIn(first), await signedIn(second)]).toEqual([1, 0]);
  });
});
