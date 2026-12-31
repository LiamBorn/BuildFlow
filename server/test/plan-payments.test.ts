/**
 * Buying, changing and ending a plan, against a pretend payment service on this computer (support/pretendPayments.ts). Never the real one.
 *
 * The service's news can come twice, late, in the wrong order, or not at all. Whatever happens to it, a workspace has to end up where the
 * service says it is, and nobody may get a plan any other way.
 */
import request from "supertest";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { PretendPayments, signed, type PretendEvent } from "./support/pretendPayments.js";
import { callHook, daysPass, mainOf, newApp, newWorkspace, visitor, withPayments, type App } from "./support/planWorkspace.js";

let payments: Awaited<ReturnType<typeof withPayments>>;
let app: App;
let service: PretendPayments;
beforeAll(async () => {
  payments = await withPayments();
  service = payments.service;
  app = await newApp();
  payments.connect(app);
});
afterEach(() => {
  service.sends = true;
  service.down = false;
});
afterAll(() => payments.restore());

type Workspace = Awaited<ReturnType<typeof newWorkspace>>;
const lastSession = () => [...service.sessions.values()].at(-1)!;
const lastVisit = () => [...service.visits.values()].at(-1)!;
const comeBack = async (mine: Workspace) => (await mine.owner.post("/api/billing/return").send({}).expect(200)).body;
const pick = async (mine: Workspace, want: string, more: object = {}) =>
  (
    await mine.owner
      .post("/api/billing/pick")
      .send({ want, ...more })
      .expect(200)
  ).body;

/** A workspace past its free days, or still in them, with something bought. */
async function withPlan(want = "pro", options: { days?: number; people?: number; period?: string } = {}) {
  const mine = await newWorkspace(app);
  if (options.days !== 0) await daysPass(app, mine.orgId, options.days ?? 15);
  await pick(mine, want, { people: options.people ?? 3, period: options.period ?? "monthly" });
  const sub = await service.pay(lastSession().id);
  return { ...mine, sub };
}

describe("picking a plan", () => {
  it("goes through the payment page, and opens the workspace when it is paid", async () => {
    const mine = await newWorkspace(app);
    await daysPass(app, mine.orgId, 15);
    const answer = await pick(mine, "pro", { people: 6, period: "yearly", origin: "http://localhost:5222" });
    expect(answer).toEqual({ configured: true, url: expect.stringContaining("/pay/") });
    // opening the page gives nothing
    expect((await mine.standing()).state).toBe("choose");
    expect(lastSession()).toMatchObject({ client_reference_id: mine.orgId, line: { price: "price_pretend_pro_yearly", quantity: 6 } });
    expect(lastSession().success_url).toMatch(/\/\?payment=back&from=settings$/);

    await service.pay(lastSession().id);
    expect(await comeBack(mine)).toMatchObject({ outcome: "bought", about: "pro" });
    expect(await mine.standing()).toMatchObject({
      state: "paid",
      plan: "pro",
      locked: false,
      bought: { period: "yearly", people: 6, failed: false }
    });
    await mine.owner.patch("/api/org").send({ name: "Asphalt and Sons" }).expect(200);
    expect(mainOf(app).getOrg(mine.orgId)?.plan).toBe("Pro");
  });

  it("says that nothing happened when somebody goes back, and closes the page they left open", async () => {
    const mine = await newWorkspace(app);
    await daysPass(app, mine.orgId, 15);
    await pick(mine, "pro");
    const left = lastSession();
    expect(await comeBack(mine)).toMatchObject({ outcome: "nothing", about: "pro", standing: { state: "choose" } });
    await pick(mine, "business");
    expect(left.status).toBe("expired");
    expect(lastSession().line.price).toBe("price_pretend_business_monthly");
  });

  it("says so when the bank hasn't answered yet, and opens when it has", async () => {
    const mine = await newWorkspace(app);
    await daysPass(app, mine.orgId, 15);
    await pick(mine, "pro");
    const sub = await service.pay(lastSession().id, { bankIsSlow: true });
    expect(await comeBack(mine)).toMatchObject({ outcome: "waiting", standing: { state: "choose", locked: true } });
    await service.paymentWorks(sub.id);
    expect((await mine.standing()).state).toBe("paid");
  });

  it("doesn't need the service's call: coming back is enough", async () => {
    const mine = await newWorkspace(app);
    await daysPass(app, mine.orgId, 15);
    await pick(mine, "pro");
    service.sends = false;
    await service.pay(lastSession().id);
    expect((await mine.standing()).state).toBe("choose");
    expect((await comeBack(mine)).outcome).toBe("bought");
    expect((await mine.standing()).state).toBe("paid");
  });

  it("charges nothing before the free days are over, and leaves everything open until then", async () => {
    const mine = await withPlan("pro", { days: 4, people: 2 });
    const standing = await mine.standing();
    expect(standing).toMatchObject({ state: "paid", plan: "pro", daysLeft: 10, addOns: ["time-cards"], people: { limit: null } });
    expect(Math.abs(mine.sub.trial_end! * 1000 - Date.parse(standing.freeUntil!))).toBeLessThan(1000);
    // the service takes no later first payment that is less than two days away: then it is charged at once
    const late = await withPlan("pro", { days: 13 });
    expect(late.sub.trial_end).toBeNull();
  });

  it("is for the Owner's own workspace: nobody else's, whatever is sent", async () => {
    const paying = await withPlan("pro");
    const stranger = await newWorkspace(app);
    const customer = paying.sub.customer;
    // this opened somebody else's bills before: the email or the customer was taken from the request
    const bills = await stranger.owner.post("/api/billing/portal").send({ email: paying.email, customerId: customer });
    expect(bills.status).toBe(404);
    await stranger.owner.post("/api/billing/end").send({ what: "plan" }).expect(404);
    const admin = await paying.join("admin");
    for (const route of ["pick", "end", "keep", "portal", "return"]) await admin.post(`/api/billing/${route}`).send({}).expect(403);
    for (const route of ["pick", "end", "keep", "portal", "return"]) await request(app).post(`/api/billing/${route}`).send({}).expect(401);
  });

  it("says it in words when the service doesn't answer, and changes nothing", async () => {
    const mine = await newWorkspace(app);
    service.down = true;
    const refused = await mine.owner.post("/api/billing/pick").send({ want: "pro" }).expect(502);
    expect(refused.body.error).toContain("Nothing was changed and nothing was charged");
  }, 60_000);
});

describe("changing a plan", () => {
  it("shows the difference on the payment page and takes effect when it is confirmed there", async () => {
    const mine = await withPlan("pro", { people: 3 });
    const answer = await pick(mine, "business", { people: 5, period: "yearly" });
    expect(answer.url).toContain("/portal/");
    expect(lastVisit()).toMatchObject({
      customer: mine.sub.customer,
      flow: {
        type: "subscription_update_confirm",
        subscription: mine.sub.id,
        item: { price: "price_pretend_business_yearly", quantity: 5 }
      }
    });
    // back without confirming, a refused card included
    expect(await comeBack(mine)).toMatchObject({ outcome: "nothing", standing: { plan: "pro", bought: { people: 3 } } });
    await pick(mine, "business", { people: 5, period: "yearly" });
    await service.confirm(lastVisit());
    expect(await comeBack(mine)).toMatchObject({
      outcome: "changed",
      about: "business",
      standing: { plan: "business", bought: { people: 5, period: "yearly" }, addOns: ["time-cards"] }
    });
    // asking for what is already there costs no visit
    expect((await pick(mine, "business", { people: 5, period: "yearly" })).done).toBe(true);
  });

  it("makes the rules of the service's page once, not for every visit", async () => {
    const mine = await withPlan("pro");
    const made = () => service.asked.filter((question) => question === "POST /v1/billing_portal/configurations").length;
    await pick(mine, "business");
    const once = made();
    await pick(mine, "business");
    await mine.owner.post("/api/billing/portal").send({}).expect(200);
    expect(once).toBe(1);
    expect(made()).toBe(1);
  });

  it("sells TimeCard to a plan only, Free included: to nothing it would be paid for and stay shut", async () => {
    const mine = await newWorkspace(app);
    const add = () => mine.owner.post("/api/billing/pick").send({ want: "time-cards", people: 2 });
    expect((await add().expect(409)).body.code).toBe("plan_first");
    await daysPass(app, mine.orgId, 15);
    expect((await add().expect(409)).body.code).toBe("plan_first");
    await pick(mine, "free");
    await add().expect(200);
    await service.pay(lastSession().id);
    expect(await comeBack(mine)).toMatchObject({
      outcome: "bought",
      about: "time-cards",
      standing: { state: "free", addOns: ["time-cards"] }
    });
    // paid for two people, so on Free two is the most now
    expect((await mine.standing()).people).toMatchObject({ limit: 2, room: 1 });
  });

  it("ends the separate TimeCard when the new plan holds it, so it isn't paid twice", async () => {
    const mine = await withPlan("pro");
    expect((await mine.standing()).addOns).toEqual([]);
    await pick(mine, "time-cards", { people: 3 });
    const extra = await service.pay(lastSession().id);
    expect(await comeBack(mine)).toMatchObject({
      outcome: "bought",
      about: "time-cards",
      standing: { plan: "pro", addOns: ["time-cards"] }
    });
    await pick(mine, "business");
    await service.confirm(lastVisit());
    expect(service.subscriptions.get(extra.id)?.status).toBe("canceled");
    expect(await mine.standing()).toMatchObject({ plan: "business", addOns: ["time-cards"], boughtAddOns: {} });
    await mine.owner.post("/api/billing/pick").send({ want: "time-cards" }).expect(409);
  });
});

describe("ending a plan, and payments that fail", () => {
  it("goes on until the end of what is paid, can be kept after all, and then is Free", async () => {
    const mine = await withPlan("pro", { people: 6 });
    await pick(mine, "free");
    expect(lastVisit().flow).toMatchObject({ type: "subscription_cancel", subscription: mine.sub.id });
    await service.confirm(lastVisit());
    const back = await comeBack(mine);
    expect(back).toMatchObject({ outcome: "ending", about: "pro", standing: { state: "paid", plan: "pro", bought: { renewsAt: null } } });
    expect(Date.parse(back.standing.bought.endsAt)).toBeGreaterThan(Date.now() + 20 * 86_400_000);
    // a change has to wait until it is kept
    expect((await mine.owner.post("/api/billing/pick").send({ want: "business" }).expect(409)).body.code).toBe("ending");

    const kept = await mine.owner.post("/api/billing/keep").send({ what: "plan" }).expect(200);
    expect(kept.body.standing.bought).toMatchObject({ endsAt: null, renewsAt: expect.any(String) });

    await service.endsLater(mine.sub.id);
    await service.periodPasses(mine.sub.id);
    expect(await mine.standing()).toMatchObject({ state: "free", plan: "free", locked: false, ended: { plan: "pro", because: "asked" } });
    await mine.owner.patch("/api/org").send({ name: "Asphalt and Sons" }).expect(200);
    // and it can be picked again
    await pick(mine, "pro");
    expect(lastSession().customer).toBe(mine.sub.customer);
    await service.pay(lastSession().id);
    expect((await mine.standing()).state).toBe("paid");
  });

  it.each(["unpaid", "paused"])("ends at Free too when the service gives up by calling it %s", async (word) => {
    const mine = await withPlan("pro");
    await daysPass(app, mine.orgId, 20);
    await service.change(mine.sub.id, (sub) => void (sub.status = word as typeof sub.status));
    expect(await mine.standing()).toMatchObject({ state: "free", locked: false, ended: { plan: "pro", because: "unpaid" } });
  });

  it("goes on while a failed payment is tried again, and ends at Free when the service gives up", async () => {
    const mine = await withPlan("pro");
    await service.paymentFails(mine.sub.id);
    expect(await mine.standing()).toMatchObject({ state: "past_due", locked: false, bought: { failed: true } });
    await mine.owner.patch("/api/org").send({ name: "Asphalt and Sons" }).expect(200);
    expect((await mine.owner.post("/api/billing/pick").send({ want: "business" }).expect(409)).body.code).toBe("past_due");
    // another card, on the service's page
    await mine.owner.post("/api/billing/portal").send({}).expect(200);
    await service.paymentWorks(mine.sub.id);
    expect(await comeBack(mine)).toMatchObject({ outcome: "looked", standing: { state: "paid" } });

    await service.paymentFails(mine.sub.id);
    await service.over(mine.sub.id, "payment_failed");
    expect(await mine.standing()).toMatchObject({ state: "free", locked: false, ended: { plan: "pro", because: "unpaid" } });
  });

  it("stays with the workspace when somebody else becomes its Owner", async () => {
    const mine = await withPlan("pro");
    const next = await mine.join("admin");
    const { account } = (await next.get("/api/auth/me").expect(200)).body;
    await mine.owner.post("/api/org/transfer").send({ accountId: account.id }).expect(200);
    expect((await mine.standing(next)).state).toBe("paid");
    expect((await next.post("/api/billing/portal").send({}).expect(200)).body.configured).toBe(true);
    await mine.owner.post("/api/billing/portal").send({}).expect(403);
  });
});

describe("news from the payment service", () => {
  const about = (id: string) => service.news.filter((event) => (event.data.object as { id: string }).id === id);

  it("does the same once when it comes twice", async () => {
    const mine = await withPlan("pro");
    const [first] = about(mine.sub.id);
    await service.paymentFails(mine.sub.id);
    for (let i = 0; i < 3; i += 1) expect(await service.deliver(first)).toBe(200);
    expect((await mine.standing()).state).toBe("past_due");
    const rows = mainOf(app).all("SELECT id FROM subscriptions WHERE orgId = ?", [mine.orgId]);
    expect(rows).toHaveLength(1);
  });

  it("ends up right in any order it comes in", async () => {
    // Bought, failed, paid after all, told to end, over: five things a second apart, in every order that five things have.
    const base = Math.floor(Date.now() / 1000) + 10;
    const mine = await newWorkspace(app);
    await daysPass(app, mine.orgId, 15);
    await pick(mine, "pro", { people: 2 });
    service.sends = false;
    const sub = await service.pay(lastSession().id);
    const session = about(lastSession().id)[0];
    const step = async (at: number, type: string, how: Parameters<PretendPayments["change"]>[1]) =>
      service.change(sub.id, how, type, base + at);
    const story: PretendEvent[] = [
      await step(0, "customer.subscription.created", () => undefined),
      await step(1, "customer.subscription.updated", (now) => void (now.status = "past_due")),
      await step(2, "customer.subscription.updated", (now) => void (now.status = "active")),
      await step(3, "customer.subscription.deleted", (now) => void Object.assign(now, { status: "canceled", ended_at: base + 3 }))
    ];
    const orders = <T>(all: T[]): T[][] =>
      all.length < 2 ? [all] : all.flatMap((one, i) => orders(all.filter((_, j) => j !== i)).map((rest) => [one, ...rest]));
    const main = mainOf(app);
    for (const order of orders([...story, session])) {
      main.run("DELETE FROM subscriptions WHERE id = ?", [sub.id]);
      main.run("DELETE FROM plan_news");
      for (const event of order) expect(await service.deliver(event)).toBe(200);
      const row = main.get<Record<string, unknown>>("SELECT * FROM subscriptions WHERE id = ?", [sub.id]);
      const told = order.map((event) => event.type).join(" → ");
      expect(row, told).toMatchObject({ status: "canceled", orgId: mine.orgId, email: mine.email, planId: "pro", seats: 2 });
    }
    expect(await mine.standing()).toMatchObject({ state: "free", ended: { plan: "pro" } });
  }, 60_000);

  it.each(["as it happened", "the other way round"])(
    "asks the service when two changes happened in one second and nobody can tell which was last (%s)",
    async (order) => {
      const mine = await withPlan("pro");
      const at = Math.floor(Date.now() / 1000) + 30;
      service.sends = false;
      const failed = await service.change(mine.sub.id, (now) => void (now.status = "past_due"), undefined, at);
      const paid = await service.change(mine.sub.id, (now) => void (now.status = "active"), undefined, at);
      for (const event of order === "as it happened" ? [failed, paid] : [paid, failed]) await service.deliver(event);
      expect((await mine.standing()).state).toBe("paid");
    }
  );

  it("believes an answer to its own question, also when the service's clocks don't quite agree", async () => {
    const mine = await withPlan("pro");
    service.sends = false;
    // Its news is dated half a minute later than what it answers.
    const ends = await service.change(
      mine.sub.id,
      (now) => void (now.cancel_at_period_end = true),
      undefined,
      Math.floor(Date.now() / 1000) + 30
    );
    await service.deliver(ends);
    expect((await mine.standing()).bought?.endsAt).toBeTruthy();
    const kept = await mine.owner.post("/api/billing/keep").send({ what: "plan" }).expect(200);
    expect(kept.body.standing.bought.endsAt).toBeNull();
    // And an older call that comes late still changes nothing.
    await service.deliver({ ...ends, id: "evt_older", created: ends.created - 5 });
    expect((await mine.standing()).bought?.endsAt).toBeNull();
  });

  it("asks to be sent again when it couldn't be used, and uses it then", async () => {
    const mine = await withPlan("pro");
    const at = Math.floor(Date.now() / 1000) + 60;
    service.sends = false;
    const one = await service.change(mine.sub.id, (now) => void (now.status = "past_due"), undefined, at);
    const two = await service.change(mine.sub.id, (now) => void (now.status = "past_due"), undefined, at);
    await service.deliver(one);
    service.down = true;
    expect(await service.deliver(two), "anything but 2xx makes the service try again").toBe(500);
    service.down = false;
    expect(await service.deliver(two)).toBe(200);
  }, 60_000);

  it("ignores what somebody else sold with the same account, and what isn't signed", async () => {
    const mine = await newWorkspace(app);
    await daysPass(app, mine.orgId, 15);
    const foreign = {
      id: "evt_foreign",
      type: "customer.subscription.created",
      created: 1,
      data: {
        object: {
          id: "sub_foreign",
          customer: "cus_x",
          status: "active",
          metadata: {},
          items: { data: [{ id: "si", quantity: 1, price: { id: "price_other" } }] }
        }
      }
    };
    expect(await service.deliver(foreign)).toBe(200);
    expect(mainOf(app).get("SELECT id FROM subscriptions WHERE id = 'sub_foreign'")).toBeUndefined();
    const forged = JSON.stringify({
      ...foreign,
      id: "evt_forged",
      data: { object: { ...foreign.data.object, metadata: { planId: "pro", orgId: mine.orgId } } }
    });
    expect(await callHook(app, forged, signed(forged, "whsec_somebody_else"))).toBe(400);
    expect((await mine.standing()).state).toBe("choose");
  });

  it("takes Enterprise, which is agreed by hand, from what was written on it at the service", async () => {
    const mine = await newWorkspace(app);
    await daysPass(app, mine.orgId, 15);
    // saying so yourself is a wish, not a plan
    await mine.owner.post("/api/business-profile").send({ businessType: "Asphalt", selectedPlan: "enterprise" }).expect(402);
    const agreed = {
      id: "evt_agreed",
      type: "customer.subscription.created",
      created: Math.floor(Date.now() / 1000),
      data: {
        object: {
          id: "sub_agreed",
          customer: "cus_big",
          status: "active",
          livemode: false,
          metadata: { planId: "enterprise", orgId: mine.orgId },
          items: { data: [{ id: "si", quantity: 1, price: { id: "price_agreed_with_them" } }] }
        }
      }
    };
    expect(await service.deliver(agreed)).toBe(200);
    expect(await mine.standing()).toMatchObject({ state: "arranged", plan: "enterprise", people: { limit: null }, addOns: ["time-cards"] });
    expect((await mine.owner.post("/api/billing/pick").send({ want: "pro" }).expect(409)).body.code).toBe("arranged");
  });

  it("doesn't count what was bought while trying it out once it is about real money", async () => {
    const mine = await withPlan("pro");
    process.env.STRIPE_SECRET_KEY = "sk_live_pretend";
    try {
      expect(await mine.standing()).toMatchObject({ state: "trial", plan: null, bought: null, test: false });
    } finally {
      process.env.STRIPE_SECRET_KEY = "sk_test_pretend";
    }
  });
});

describe("buying on the public price page, before there is a workspace", () => {
  it("goes to the workspace of the Owner with that email, once they have confirmed it", async () => {
    const answer = await request(app)
      .post("/api/billing/checkout")
      .send({ plan: "pro", period: "monthly", seats: 4, email: "early@bird.example" })
      .expect(200);
    expect(answer.body.url).toContain("/pay/");
    await service.pay(lastSession().id);

    const owner = visitor(app);
    const signup = await owner
      .post("/api/auth/signup")
      .send({ name: "Early Bird", email: "early@bird.example", password: "Roller-Tack-2026", orgName: "Bird Paving", acceptTerms: true })
      .expect(201);
    await owner.post("/api/business-profile").send({ businessType: "Asphalt" }).expect(200);
    const standing = async () => (await owner.get("/api/bootstrap").expect(200)).body.standing;
    // anybody can type an address: it counts when it is confirmed
    expect((await standing()).state).toBe("trial");
    mainOf(app).markEmailVerified(signup.body.account.id);
    expect(await standing()).toMatchObject({ state: "paid", plan: "pro", bought: { people: 4 } });
  });

  it("buys for the workspace when the Owner is signed in, and not twice", async () => {
    const mine = await newWorkspace(app, { plan: "pro" });
    const checkout = { plan: "pro", period: "monthly", seats: 2, returnTo: "onboarding" };
    await mine.owner.post("/api/billing/checkout").send(checkout).expect(200);
    expect(lastSession()).toMatchObject({
      client_reference_id: mine.orgId,
      success_url: expect.stringContaining("payment=back&from=onboarding")
    });
    await service.pay(lastSession().id);
    expect((await mine.standing()).state).toBe("paid");
    expect((await mine.owner.post("/api/billing/checkout").send(checkout).expect(409)).body.code).toBe("has_plan");
  });
});
