/**
 * What a workspace without a plan may still do after its free days.
 *
 * The rule lives in one place (features/plans/lock.ts) and follows from the capability a route asks for. What these tests protect is the
 * safe side: a route, a capability or a public address that somebody adds later without thinking of plans must be refused in a locked
 * workspace, or make one of the lists below fail until they have decided.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ADD_ON_NEEDED, PLAN_NEEDED } from "@buildflow/shared";
import { GOES_ON_WITHOUT_PLAN, mayNeedPlan } from "../src/features/plans/lock.js";
import { ROUTE_POLICY, allCapabilities, type Capability, type Policy } from "../src/permissions.js";
import { daysPass, newApp, newWorkspace, withPayments, type App } from "./support/planWorkspace.js";

const changing = Object.entries(ROUTE_POLICY).filter(([key]) => !key.startsWith("GET "));
const refusedWithoutPlan = (key: string, policy: Policy) => mayNeedPlan(policy, key.split(" ")[0], key);

describe("the rule", () => {
  it("refuses whatever nobody thought about", () => {
    // a capability that was added and never put on the list
    expect(mayNeedPlan("files.write" as Capability, "POST", "POST /api/files")).toBe(true);
    // a route for everybody who is signed in, the policy that names no capability
    expect(mayNeedPlan("signed-in", "POST", "POST /api/something-new")).toBe(true);
    expect(mayNeedPlan("signed-in", "PUT", "PUT /api/measurements/:id")).toBe(true);
    // a route without any policy
    expect(mayNeedPlan(undefined, "POST", "POST /api/something-new")).toBe(true);
    // reading never needs a plan, whatever it is called
    expect(mayNeedPlan("files.write" as Capability, "GET", "GET /api/files")).toBe(false);
  });

  /* A NEW CAPABILITY makes this fail. Decide: does it change the workspace's work (leave GOES_ON_WITHOUT_PLAN alone, add it here), or is it
     about reading, paying, leaving or oneself (add it to GOES_ON_WITHOUT_PLAN)? */
  it("has decided about every capability there is", () => {
    const needsPlan = allCapabilities().filter((capability) => !GOES_ON_WITHOUT_PLAN.has(capability));
    expect(needsPlan.sort()).toEqual(
      [
        "assignments.write",
        "calendar.write",
        "delayiq.log",
        "dependencies.write",
        "field.report",
        "import.commit",
        "import.preview",
        "integrations.connect",
        "jobs.delete",
        "jobs.write",
        "materials.delete",
        "notify.send",
        "org.settings",
        "projects.delete",
        "projects.write",
        "resources.delete",
        "resources.write",
        "sampledata.write",
        "schedule.baseline",
        "scheduletool.write",
        "team.invite",
        "team.permission",
        "timecard.approve",
        "timecard.log",
        "variance.resolve"
      ].sort()
    );
  });

  /* A NEW ROUTE that changes something and goes on without a plan makes this fail: also one that is open to people without a login, which
     no capability can stop. If it changes a workspace's work it has to ask `plans` itself, as joining with an invite does. */
  it("lets exactly these changing routes go on", () => {
    const goesOn = changing.filter(([key, policy]) => !refusedWithoutPlan(key, policy)).map(([key]) => key);
    expect(goesOn.sort()).toEqual(
      [
        // signing in and out, one's own login
        "PATCH /api/auth/account",
        "POST /api/auth/demo",
        "POST /api/auth/invite/accept",
        "POST /api/auth/login",
        "POST /api/auth/logout",
        "POST /api/auth/lost-phone/start",
        "POST /api/auth/lost-phone/stop",
        "POST /api/auth/reset",
        "POST /api/auth/reset/request",
        "POST /api/auth/second-step",
        "POST /api/auth/second-step/lost",
        "POST /api/auth/signup",
        "POST /api/auth/verify",
        "POST /api/auth/verify/request",
        // oneself
        "DELETE /api/calendar/:provider",
        "DELETE /api/me/devices/:id",
        "DELETE /api/me/security/devices",
        "DELETE /api/me/security/devices/:id",
        "POST /api/me/security/backup-codes",
        "POST /api/me/security/lost-phone/stop",
        "POST /api/me/security/password",
        "POST /api/me/security/two-step/confirm",
        "POST /api/me/security/two-step/off",
        "POST /api/me/security/two-step/start",
        "PUT /api/me/settings/:key",
        "POST /api/workspaces",
        "POST /api/workspaces/:id/switch",
        // paying
        "POST /api/billing/checkout",
        "POST /api/billing/end",
        "POST /api/billing/keep",
        "POST /api/billing/pick",
        "POST /api/billing/portal",
        "POST /api/billing/return",
        "POST /api/billing/webhook",
        // leaving, handing over, fewer people
        "DELETE /api/team/invites/:id",
        "DELETE /api/team/users/:id",
        "POST /api/org/leave",
        "POST /api/org/transfer",
        // the Mac app: asking, connecting, and what changes nothing
        "POST /api/desktop/ask",
        "POST /api/desktop/disconnect",
        "POST /api/desktop/inbox/state",
        "POST /api/desktop/proposals/:id/reject",
        "POST /api/desktop/token",
        "POST /desktop/connect",
        // writing to us, and what isn't about a workspace
        "POST /api/contact-sales",
        "POST /api/feedback",
        "POST /api/ops/backup",
        "POST /api/updates/subscribe",
        "POST /api/waitlist",
        "POST /api/waitlist/announce"
      ].sort()
    );
  });
});

describe("a workspace whose free days are over", () => {
  let payments: Awaited<ReturnType<typeof withPayments>>;
  let app: App;
  let locked: Awaited<ReturnType<typeof newWorkspace>>;
  beforeAll(async () => {
    payments = await withPayments();
    app = await newApp();
    locked = await newWorkspace(app);
    await daysPass(app, locked.orgId, 15);
  });
  afterAll(() => payments.restore());

  it("is refused every other change there is, by the server, whatever is sent", async () => {
    expect((await locked.standing()).locked).toBe(true);
    // The Mac's routes take a device key and not this session; desktop-inbox.test.ts has them.
    const routes = changing.filter(([key, policy]) => refusedWithoutPlan(key, policy) && !key.includes("/api/desktop/"));
    expect(routes.length).toBeGreaterThan(50);
    const got: Record<string, string> = {};
    for (const [key] of routes) {
      const [method, address] = key.split(" ");
      const verb = method.toLowerCase() as "post" | "put" | "patch" | "delete";
      const res = await locked.owner[verb](address.replace(/:\w+/g, "none")).send({});
      if (res.status !== 402 || res.body.code !== PLAN_NEEDED) got[key] = `${res.status} ${JSON.stringify(res.body).slice(0, 80)}`;
    }
    expect(got).toEqual({});
  });

  it("goes on reading, downloading, and everything about oneself", async () => {
    const { owner } = locked;
    for (const address of [
      "/api/bootstrap",
      "/api/team",
      "/api/projects",
      "/api/schedule",
      "/api/field-updates",
      "/api/time-entries",
      "/api/workspaces"
    ]) {
      expect((await owner.get(address)).status, address).toBe(200);
    }
    await owner.put("/api/me/settings/tutorial").send({ value: "done" }).expect(200);
    await owner.post("/api/feedback").send({ category: "idea", message: "Still here.", page: "#dashboard" }).expect(201);
    await owner.patch("/api/auth/account").send({ name: "Dana B." }).expect(200);
  });

  it("tells the Owner to pick a plan, and everybody else to ask the Owner", async () => {
    const other = await newWorkspace(app);
    const member = await other.join("member");
    const admin = await other.join("admin");
    await daysPass(app, other.orgId, 15);
    const asOwner = await other.owner.patch("/api/org").send({ name: "Asphalt and Sons" }).expect(402);
    expect(asOwner.body.error).toContain("pick a plan");
    expect((await admin.patch("/api/org").send({ name: "Asphalt and Sons" }).expect(402)).body.error).toContain("Ask the Owner");
    expect((await member.post("/api/field-updates").send({}).expect(402)).body.error).toContain("Ask the Owner");
    // the rights come first: what a Member may never do isn't a question of money
    await member.patch("/api/org").send({ name: "Mine" }).expect(403);
  });

  it("opens again the moment Free is picked, with everything still in it", async () => {
    const mine = await newWorkspace(app);
    const everything = async () => {
      const { projects, jobs, crews, assignments } = (await mine.owner.get("/api/bootstrap").expect(200)).body;
      return { projects, jobs, crews, assignments };
    };
    const before = await everything();
    expect(before.jobs.length).toBeGreaterThan(0);
    await daysPass(app, mine.orgId, 30);
    await mine.owner.patch("/api/org").send({ name: "Asphalt and Sons" }).expect(402);
    const picked = await mine.owner.post("/api/billing/pick").send({ want: "free" }).expect(200);
    expect(picked.body.standing).toMatchObject({ state: "free", locked: false, plan: "free" });
    await mine.owner.patch("/api/org").send({ name: "Asphalt and Sons" }).expect(200);
    expect(await everything()).toEqual(before);
  });

  it("keeps logged hours readable on Free, and says which add-on logging needs", async () => {
    const mine = await newWorkspace(app, { plan: "free" });
    await daysPass(app, mine.orgId, 15);
    expect(await mine.standing()).toMatchObject({ state: "free", addOns: [] });
    await mine.owner.get("/api/time-entries").expect(200);
    await mine.owner.get("/api/time-entries/team?from=2026-06-01&to=2026-06-07").expect(200);
    const refused = await mine.owner.post("/api/time-entries").send({}).expect(402);
    expect(refused.body).toMatchObject({ code: ADD_ON_NEEDED, addOn: "time-cards" });
    // Free changes everything else
    await mine.owner.patch("/api/org").send({ name: "Asphalt and Sons" }).expect(200);
  });
});
