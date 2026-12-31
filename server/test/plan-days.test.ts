/**
 * The free days: when they begin, when they end, and the one thing that must never happen.
 *
 * A server that can't take money must never lock anybody: there would be no way out. So the first test has no payments at all and a
 * workspace that is months old, like the one of the person who built this.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { FREE_DAYS } from "@buildflow/shared";
import { daysPass, mainOf, newApp, newWorkspace, visitor, withPayments } from "./support/planWorkspace.js";
import { pretendSettings } from "./support/pretendPayments.js";

const saved = { ...process.env };
let restore: (() => Promise<void>) | null = null;
afterEach(async () => {
  await restore?.();
  restore = null;
  process.env = { ...saved };
});

const DAY = 86_400_000;
const daysUntil = (iso: string | null) => (Date.parse(iso!) - Date.now()) / DAY;

describe("while payments aren't set up", () => {
  it("nothing ends, nothing is locked and nothing is counted, however old the workspace is", async () => {
    const app = await newApp();
    const mine = await newWorkspace(app, { plan: "pro" });
    await daysPass(app, mine.orgId, 200);
    expect(await mine.standing()).toMatchObject({ state: "open", locked: false, freeUntil: null, daysLeft: 0, addOns: ["time-cards"] });
    const page = (await mine.owner.get("/api/bootstrap").expect(200)).body;
    expect(page).toMatchObject({ trialEndsAt: null, billingStatus: "free" });
    await mine.owner.patch("/api/org").send({ name: "Asphalt and Sons" }).expect(200);
    // and more people than Free holds
    for (let i = 0; i < 6; i += 1) await mine.join();
    expect((await mine.owner.get("/api/team").expect(200)).body.people).toMatchObject({ used: 7, limit: null, room: null, full: false });
    // buying answers that it can't, instead of failing
    const buy = await mine.owner.post("/api/billing/pick").send({ want: "pro" }).expect(200);
    expect(buy.body.configured).toBe(false);
  });

  it("half a set-up is no set-up: a key without the webhook or a price locks nobody", async () => {
    const all = pretendSettings("http://127.0.0.1:9");
    for (const missing of ["STRIPE_WEBHOOK_SECRET", "STRIPE_PRICE_BUSINESS_YEARLY"]) {
      process.env = { ...saved, ...all };
      delete process.env[missing];
      const app = await newApp();
      const mine = await newWorkspace(app);
      await daysPass(app, mine.orgId, 200);
      expect((await mine.standing()).state, missing).toBe("open");
    }
    // the add-on's price alone is allowed to be missing: then only the add-on isn't sold
    process.env = { ...saved, ...all };
    delete process.env.STRIPE_PRICE_TIMECARD_YEARLY;
    const app = await newApp();
    const mine = await newWorkspace(app);
    expect(await mine.standing()).toMatchObject({ state: "trial", sells: { pro: true, business: true, "time-cards": false } });
  });
});

describe("when payments are switched on", () => {
  it("gives a workspace that is months old 14 fresh days from that moment, also across a restart", async () => {
    const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "buildflow-switch-on-")), "test.sqlite");
    const without = await newApp(file);
    const old = await newWorkspace(without);
    await daysPass(without, old.orgId, 200);
    expect((await old.standing()).state).toBe("open");

    // the same data, started again with the settings in place
    ({ restore } = await withPayments());
    const app = await newApp(file);
    const agent = visitor(app);
    await agent.post("/api/auth/login").send({ email: old.email, password: "Roller-Tack-2026" }).expect(200);
    const first = await old.standing(agent);
    expect(first).toMatchObject({ state: "trial", locked: false, daysLeft: FREE_DAYS });
    expect(daysUntil(first.freeUntil)).toBeGreaterThan(13.99);
    expect(daysUntil(first.freeUntil)).toBeLessThanOrEqual(14);

    // another restart doesn't start them again
    const again = await newApp(file);
    const later = visitor(again);
    await later.post("/api/auth/login").send({ email: old.email, password: "Roller-Tack-2026" }).expect(200);
    expect((await old.standing(later)).freeUntil).toBe(first.freeUntil);

    // and they do run out
    await daysPass(again, old.orgId, 13);
    expect(await old.standing(later)).toMatchObject({ state: "trial", daysLeft: 1 });
    await daysPass(again, old.orgId, 1);
    expect(await old.standing(later)).toMatchObject({ state: "choose", locked: true, daysLeft: 0, freeUntil: null });
  });

  it("counts going from trying it out to real money as switching on", async () => {
    const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "buildflow-go-live-")), "test.sqlite");
    process.env = { ...saved, ...pretendSettings("http://127.0.0.1:9") };
    const trying = await newApp(file);
    const mine = await newWorkspace(trying);
    await daysPass(trying, mine.orgId, 40);
    expect((await mine.standing()).state).toBe("choose");
    // a made-up word in the shape of a live key; no question is asked with it here
    process.env.STRIPE_SECRET_KEY = "sk_live_pretend";
    expect(await mine.standing()).toMatchObject({ state: "trial", daysLeft: FREE_DAYS, test: false });
  });
});

describe("the free days of a workspace", () => {
  it("are 14, for the second one too, and end at Free only for who picked it", async () => {
    ({ restore } = await withPayments());
    const app = await newApp();
    const mine = await newWorkspace(app);
    expect(await mine.standing()).toMatchObject({ state: "trial", daysLeft: 14, addOns: ["time-cards"], people: { limit: null } });
    await daysPass(app, mine.orgId, 15);
    expect((await mine.standing()).state).toBe("choose");

    const second = await mine.owner.post("/api/workspaces").send({}).expect(201);
    await mine.owner.post("/api/business-profile").send({ businessType: "Roofing", selectedPlan: "free" }).expect(200);
    expect(await mine.standing()).toMatchObject({ state: "trial", daysLeft: 14, wish: "free" });
    // the first one still waits for a plan, and the switcher says so
    const list = (await mine.owner.get("/api/workspaces").expect(200)).body.workspaces as Array<{ id: string; locked: boolean }>;
    expect(list.map(({ id, locked }) => [id === mine.orgId, locked])).toEqual([
      [true, true],
      [false, false]
    ]);
    await daysPass(app, second.body.activeId, 15);
    expect(await mine.standing()).toMatchObject({ state: "free", locked: false, plan: "free" });
  });

  it("begin when setting up is finished, so nobody's first visit is their last", async () => {
    ({ restore } = await withPayments());
    const app = await newApp();
    const late = await newWorkspace(app, { setUp: false });
    await daysPass(app, late.orgId, 40);
    await late.owner.post("/api/business-profile").send({ businessType: "Asphalt" }).expect(200);
    expect(await late.standing()).toMatchObject({ state: "trial", daysLeft: 14 });
    // setting it up again later doesn't make new days
    await daysPass(app, late.orgId, 10);
    await late.owner.post("/api/business-profile").send({ businessType: "Roofing" }).expect(200);
    expect((await late.standing()).daysLeft).toBe(4);
  });

  it("never end for the demo, or for a workspace made while looking at it", async () => {
    ({ restore } = await withPayments());
    const app = await newApp();
    const demo = visitor(app);
    await demo.post("/api/auth/demo").expect(200);
    mainOf(app).run("UPDATE orgs SET createdAt = '2025-01-01T00:00:00.000Z'");
    await daysPass(app, "org-demo", 100);
    expect((await demo.get("/api/bootstrap").expect(200)).body.standing.state).toBe("open");
    await demo.post("/api/workspaces").send({}).expect(201);
    expect((await demo.get("/api/bootstrap").expect(200)).body.standing.state).toBe("open");
    expect((await demo.post("/api/billing/pick").send({ want: "pro" }).expect(200)).body.configured).toBe(false);
  });
});
