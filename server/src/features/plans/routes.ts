/**
 * Picking, changing and ending a plan, and coming back from the payment page.
 *
 * Nothing in here gives anybody a plan. Every route that costs money only opens a page of the payment service; what was really paid is
 * learned from the service itself (news.ts). And every route works for the caller's own workspace only: nobody names a customer, an email
 * or a workspace in the request.
 */
import express from "express";
import type Stripe from "stripe";
import { z } from "zod";
import {
  ADD_ONS,
  MAX_PEOPLE,
  PLANS,
  onboardingProductOptions,
  paidPlanIds,
  planPeriods,
  type OnboardingProductId,
  type PaidPlanId,
  type PaymentOutcome,
  type PaymentReturn,
  type PlanPeriod
} from "@buildflow/shared";
import {
  billingMode,
  configuredPlans,
  constructWebhookEvent,
  createCheckoutSession,
  createPortalSession,
  getStripe,
  isBillingConfigured,
  isWebhookConfigured,
  sells,
  type CheckoutResult,
  type PortalErrand,
  type PortalResult
} from "../../billing.js";
import type { FeatureContext } from "../index.js";
import { PlanNews } from "./news.js";
import { isRunning, type Purchase } from "./standing.js";

const HOUR = 60 * 60 * 1000;
const addOnIds = onboardingProductOptions.map((option) => option.id) as [OnboardingProductId, ...OnboardingProductId[]];

/** What somebody set out to do on the payment page. Kept so that the page they come back to can say what came of it. */
type Errand =
  | { kind: "buy"; about: PaidPlanId | OnboardingProductId; session: string }
  | { kind: "change"; about: PaidPlanId | OnboardingProductId; subscription: string; period: PlanPeriod; people: number }
  | { kind: "end"; about: PaidPlanId | OnboardingProductId; subscription: string }
  | { kind: "look" };

const where = { origin: z.string().url().optional(), returnTo: z.enum(["settings", "onboarding"]).default("settings") };
const pickSchema = z.object({
  want: z.enum(["free", ...paidPlanIds, ...addOnIds]),
  period: z.enum(planPeriods).default("monthly"),
  people: z.number().int().min(1).max(MAX_PEOPLE).optional(),
  ...where
});
const whichSchema = z.object({ what: z.enum(["plan", ...addOnIds]), ...where });
const checkoutSchema = z.object({
  plan: z.enum(paidPlanIds),
  period: z.enum(planPeriods),
  seats: z.number().int().min(1).max(MAX_PEOPLE).optional(),
  email: z.string().email().optional(),
  origin: z.string().url().optional(),
  /** Where the payment page sends the person back: the price page (default), into the program after onboarding, or Settings › Billing. */
  returnTo: z.enum(["plans", "onboarding", "settings"]).optional()
});

const nameOf = (id: PaidPlanId | OnboardingProductId | "enterprise") =>
  id in ADD_ONS ? ADD_ONS[id as OnboardingProductId].name : PLANS[id as PaidPlanId].name;

export function registerPlanRoutes(app: express.Express, context: FeatureContext): void {
  const { store, mainStore, plans, redirectBase, costLimit } = context;
  const news = new PlanNews(mainStore, plans);
  const errandOf = (orgId: string) => plans.fact(`errand:${orgId}`);
  const portalSettings = plans.fact("payment page settings");
  const standingOf = (req: express.Request) => plans.standing(req.org!.id, store);

  /** Both ways back, paid or not, lead to one address: the page there asks what happened (POST /api/billing/return). */
  const wayBack = (req: express.Request, from: { origin?: string; returnTo: "settings" | "onboarding" }) =>
    `${redirectBase(req, from.origin)}/?payment=back&from=${from.returnTo}`;

  /** 200 with configured:false is a normal answer ("nothing can be bought here yet"), which the page shows as a notice. */
  const answer = (res: express.Response, result: CheckoutResult | PortalResult) =>
    void res
      .status(200)
      .json(result.ok ? { configured: true, url: result.url } : { configured: false, reason: result.reason, message: result.message });

  const failed = (res: express.Response, doing: string, error: unknown) => {
    console.error(`[plans] ${doing} failed:`, error instanceof Error ? error.message : error);
    res.status(502).json({ error: "The payment page didn't answer. Nothing was changed and nothing was charged. Please try again." });
  };

  /** Closes a payment page that is still open in another window, so that nobody can pay for two things at once. */
  const closeOpenPage = async (orgId: string) => {
    const fact = errandOf(orgId);
    const errand = JSON.parse(fact.read() ?? "null") as Errand | null;
    const stripe = getStripe();
    if (errand?.kind !== "buy" || !stripe) return;
    const session = await stripe.checkout.sessions.retrieve(errand.session);
    if (session.status === "open") await stripe.checkout.sessions.expire(errand.session);
    if (session.status === "complete") await learnFrom(session);
    fact.forget();
  };

  /** What was bought on a finished payment page, asked of the service itself. */
  const learnFrom = async (session: Stripe.Checkout.Session): Promise<Purchase | undefined> => {
    news.linkSession(session);
    mainStore.flush();
    const id = typeof session.subscription === "string" ? session.subscription : session.subscription?.id;
    return id ? news.ask(id) : undefined;
  };

  /** Opens the payment page for something this workspace doesn't have yet. */
  const buy = async (
    req: express.Request,
    want: {
      product: PaidPlanId | OnboardingProductId;
      period: PlanPeriod;
      people?: number;
      origin?: string;
      returnTo: "settings" | "onboarding";
    }
  ): Promise<CheckoutResult> => {
    const orgId = req.org!.id;
    const standing = standingOf(req);
    const back = wayBack(req, want);
    const result = await createCheckoutSession({
      plan: want.product,
      period: want.period,
      seats: want.people ?? standing.bought?.people ?? standing.people.used,
      atLeast: standing.people.used,
      orgId,
      customerId: plans.purchases(orgId).find((row) => row.customerId)?.customerId ?? undefined,
      email: req.account!.email,
      freeUntil: standing.freeUntil ? new Date(standing.freeUntil) : undefined,
      successUrl: back,
      cancelUrl: back
    });
    if (result.ok) errandOf(orgId).write(JSON.stringify({ kind: "buy", about: want.product, session: result.id } satisfies Errand));
    return result;
  };

  /** Opens the payment service's page for something this workspace has. */
  const visit = async (
    req: express.Request,
    customerId: string,
    from: { origin?: string; returnTo: "settings" | "onboarding" },
    errand: Errand,
    portal?: PortalErrand
  ): Promise<PortalResult> => {
    const result = await createPortalSession({ customerId, returnUrl: wayBack(req, from), errand: portal }, portalSettings);
    if (result.ok) errandOf(req.org!.id).write(JSON.stringify(errand));
    return result;
  };

  app.get("/api/billing/status", (_req, res) => {
    res.json({ configured: isBillingConfigured(), mode: billingMode(), webhookReady: isWebhookConfigured(), plans: configuredPlans() });
  });

  /* A plan or an add-on: picking it, or changing it when it is already there. Free takes effect at once, or, with a paid plan running,
     goes to the payment service's page where that one is ended. */
  app.post("/api/billing/pick", costLimit("billing-checkout", 20, HOUR), async (req, res) => {
    const parsed = pickSchema.safeParse(req.body);
    if (!parsed.success) return void res.status(400).json({ error: "Choose a plan, how it is paid, and for how many people." });
    const { want, period, people, ...from } = parsed.data;
    const orgId = req.org!.id;
    try {
      if (want === "free") {
        await closeOpenPage(orgId);
        const running = plans.runningPlan(orgId);
        if (running?.customerId && !running.endsAt) {
          const errand = { kind: "end", about: running.planId as PaidPlanId, subscription: running.id } satisfies Errand;
          return answer(res, await visit(req, running.customerId, from, errand, { kind: "end", subscriptionId: running.id }));
        }
        store.recordWorkspaceSetup({ selectedPlan: "free" });
        const standing = standingOf(req);
        plans.label(orgId, standing);
        return void res.json({ done: true, standing });
      }
      const demo = plans.isDemo(orgId);
      if (!sells(want) || demo) {
        const message = demo
          ? "This is the demo. Make a workspace of your own to pick a plan."
          : `${nameOf(want)} can't be bought here yet. Nothing is charged, and everything stays open.`;
        return void res.json({ configured: false, reason: "not_configured", message });
      }
      await closeOpenPage(orgId);
      const isPlan = (paidPlanIds as readonly string[]).includes(want);
      const has = isPlan ? plans.runningPlan(orgId) : plans.runningAddOn(orgId, want as OnboardingProductId);
      const standing = standingOf(req);
      if (!isPlan && standing.plan && PLANS[standing.plan].includes.includes(want as OnboardingProductId)) {
        return void res.status(409).json({ error: `${nameOf(want)} is already part of ${PLANS[standing.plan].name}.`, code: "included" });
      }
      // An extra to nothing would be paid for and couldn't be used once the free days are over.
      if (!isPlan && !standing.plan && !standing.ended && standing.wish !== "free") {
        return void res.status(409).json({ error: `Pick a plan first, Free works too. Then add ${nameOf(want)}.`, code: "plan_first" });
      }
      if (!has?.customerId) return answer(res, await buy(req, { product: want, period, people, ...from }));

      if (has.planId === "enterprise") {
        return void res.status(409).json({ error: "Your Enterprise plan was agreed with us. Write to us to change it.", code: "arranged" });
      }
      if (has.status === "past_due") {
        return void res
          .status(409)
          .json({ error: "The last payment didn't go through. Put that right first, then change the plan.", code: "past_due" });
      }
      if (has.endsAt) {
        return void res
          .status(409)
          .json({ error: `${nameOf(has.planId as PaidPlanId)} is set to end. Keep it first, then change it.`, code: "ending" });
      }
      const count = Math.max(people ?? has.seats ?? 1, standing.people.used);
      const stripe = getStripe()!;
      const now = await news.keep(has.id, () => stripe.subscriptions.retrieve(has.id));
      if (has.planId === want && has.period === period && has.seats === count) {
        return void res.json({ done: true, standing: standingOf(req) });
      }
      const errand = { kind: "change", about: want, subscription: has.id, period, people: count } satisfies Errand;
      const itemId = now.items.data[0].id;
      return answer(
        res,
        await visit(req, has.customerId, from, errand, { kind: "change", subscriptionId: has.id, itemId, to: want, period, people: count })
      );
    } catch (error) {
      failed(res, `opening the payment page for ${want}`, error);
    }
  });

  /* Ending the plan or an add-on. It works until the end of what is paid; the payment service's page asks once more. */
  app.post("/api/billing/end", costLimit("billing-portal", 20, HOUR), async (req, res) => {
    const parsed = whichSchema.safeParse(req.body);
    if (!parsed.success) return void res.status(400).json({ error: "Say what should end." });
    const { what, ...from } = parsed.data;
    const has = what === "plan" ? plans.runningPlan(req.org!.id) : plans.runningAddOn(req.org!.id, what);
    if (!has?.customerId) return void res.status(404).json({ error: "There is nothing running that could end.", code: "nothing_bought" });
    if (has.endsAt) return void res.json({ done: true, standing: standingOf(req) });
    try {
      const errand = { kind: "end", about: has.planId as PaidPlanId, subscription: has.id } satisfies Errand;
      answer(res, await visit(req, has.customerId, from, errand, { kind: "end", subscriptionId: has.id }));
    } catch (error) {
      failed(res, "opening the page for ending a plan", error);
    }
  });

  /* Changing one's mind about ending it. Nothing is charged for that, so it needs no page. */
  app.post("/api/billing/keep", costLimit("billing-portal", 20, HOUR), async (req, res) => {
    const parsed = whichSchema.safeParse(req.body);
    if (!parsed.success) return void res.status(400).json({ error: "Say what should go on." });
    const orgId = req.org!.id;
    const has = parsed.data.what === "plan" ? plans.runningPlan(orgId) : plans.runningAddOn(orgId, parsed.data.what);
    const stripe = getStripe();
    if (!has || !stripe)
      return void res.status(404).json({ error: "It has already ended. You can pick it again.", code: "nothing_bought" });
    try {
      const now = await news.keep(has.id, () => stripe.subscriptions.retrieve(has.id));
      // The service writes the end down in one of two ways, and takes back only the one it used.
      const back = now.cancel_at_period_end ? { cancel_at_period_end: false } : now.cancel_at ? { cancel_at: "" as const } : null;
      if (back) await news.keep(has.id, () => stripe.subscriptions.update(has.id, back));
      res.json({ done: true, standing: standingOf(req) });
    } catch (error) {
      failed(res, "keeping a plan", error);
    }
  });

  /* Bills, the card and the address on the bill. */
  app.post("/api/billing/portal", costLimit("billing-portal", 20, HOUR), async (req, res) => {
    const parsed = z.object(where).safeParse(req.body ?? {});
    if (!parsed.success) return void res.status(400).json({ error: "That didn't work. Please try again." });
    if (!isBillingConfigured())
      return void res.json({ configured: false, message: "Paying isn't set up here yet, so there are no bills." });
    const customerId = plans.purchases(req.org!.id).find((row) => row.customerId)?.customerId;
    if (!customerId)
      return void res
        .status(404)
        .json({ error: "This workspace hasn't bought anything yet, so there are no bills.", code: "nothing_bought" });
    try {
      answer(res, await visit(req, customerId, parsed.data, { kind: "look" }));
    } catch (error) {
      failed(res, "opening the bills", error);
    }
  });

  /* Back from the payment page. The address they came back on says nothing (anybody can type it): the service is asked. */
  app.post("/api/billing/return", costLimit("billing-return", 60, HOUR), async (req, res) => {
    const orgId = req.org!.id;
    const fact = errandOf(orgId);
    const errand = JSON.parse(fact.read() ?? "null") as Errand | null;
    const stripe = getStripe();
    let outcome: PaymentOutcome = "looked";
    try {
      if (stripe && errand?.kind === "buy") {
        const session = await stripe.checkout.sessions.retrieve(errand.session);
        if (session.status !== "complete") outcome = "nothing";
        else {
          const bought = await learnFrom(session);
          outcome = bought && isRunning(bought) ? "bought" : "waiting";
        }
      } else if (stripe && errand?.kind === "change") {
        const row = await news.ask(errand.subscription);
        const did = row?.planId === errand.about && row.period === errand.period && row.seats === errand.people;
        outcome = did ? "changed" : "nothing";
      } else if (stripe && errand?.kind === "end") {
        const row = await news.ask(errand.subscription);
        outcome = !row || !isRunning(row) || row.endsAt ? "ending" : "nothing";
      } else if (stripe) {
        for (const row of plans.purchases(orgId).filter(isRunning)) await news.ask(row.id);
      }
      // An open payment page is remembered: it is closed before another one opens.
      if (outcome !== "nothing" && outcome !== "waiting") fact.forget();
    } catch (error) {
      console.error("[plans] asking what happened failed:", error instanceof Error ? error.message : error);
      res
        .status(502)
        .json({ error: "The payment service didn't answer just now. If you paid, your plan shows here by itself in a few minutes." });
      return;
    }
    const about = errand && errand.kind !== "look" ? errand.about : null;
    res.json({ outcome, about, standing: standingOf(req) } satisfies PaymentReturn);
  });

  /* The public price page and the last step of setting up. A visitor has no workspace yet; the Owner of one buys for it. */
  app.post("/api/billing/checkout", costLimit("billing-checkout", 20, HOUR), async (req, res) => {
    const parsed = checkoutSchema.safeParse(req.body);
    if (!parsed.success) {
      return void res.status(400).json({ error: "Choose a plan (pro or business), a billing period, and an optional seat count." });
    }
    const { plan, period, seats, email, origin, returnTo } = parsed.data;
    try {
      if (req.org && !plans.isDemo(req.org.id) && sells(plan)) {
        return await context.withWorkspace(req.org.id, async () => {
          await closeOpenPage(req.org!.id);
          if (plans.runningPlan(req.org!.id)) {
            res.status(409).json({ error: "This workspace already has a plan. Change it in Settings, Billing.", code: "has_plan" });
            return;
          }
          const back = returnTo === "onboarding" ? "onboarding" : "settings";
          answer(res, await buy(req, { product: plan, period, people: seats, origin, returnTo: back }));
        });
      }
      const base = redirectBase(req, origin);
      const suffix = returnTo === "onboarding" ? "&from=onboarding" : returnTo === "settings" ? "&from=settings" : "#compare-plans";
      answer(
        res,
        await createCheckoutSession({
          plan,
          period,
          seats: seats ?? 1,
          email,
          successUrl: `${base}/?checkout=success&plan=${plan}${suffix}`,
          cancelUrl: `${base}/?checkout=cancelled${suffix}`
        })
      );
    } catch (error) {
      failed(res, "opening the payment page", error);
    }
  });

  // The payment service → us. The raw body, because the signature is over its exact bytes (app.ts leaves this path unparsed).
  app.post("/api/billing/webhook", express.raw({ type: "application/json" }), async (req, res) => {
    let event: Stripe.Event;
    try {
      event = constructWebhookEvent(req.body as Buffer, req.headers["stripe-signature"] as string | undefined);
    } catch (error) {
      console.error("[billing] webhook signature verification failed:", error instanceof Error ? error.message : error);
      res.status(400).json({ error: "Invalid signature" });
      return;
    }
    try {
      await news.hear(event);
    } catch (error) {
      // Anything but a 2xx makes the service send it again, for days. Saying "received" here would lose somebody's payment.
      console.error(`[billing] ${event.type} ${event.id} could not be used:`, error instanceof Error ? error.message : error);
      res.status(500).json({ error: "Could not be used just now. Send it again." });
      return;
    }
    res.json({ received: true });
  });
}
