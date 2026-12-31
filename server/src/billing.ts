/* =========================================================================
   The payment service (Stripe): its key, its prices, and everything BuildFlow asks of it.

   What a plan costs and holds is in shared/src/plans.ts. Who has which plan, what is refused and what news
   from the payment service means is in features/plans/. This file only talks to the service.

   Without STRIPE_SECRET_KEY nothing can be bought and nothing is ever locked: every billing answer says "not
   configured". No card number ever touches this server; the service's own pages take it.

   TO SWITCH PAYMENTS ON, everything below has to be set (server/.env, or the host's settings). Until all of it
   is there, `paymentsReady()` is false and BuildFlow behaves as if there were no payments. The free days of
   every workspace begin at the moment it becomes true.
     STRIPE_SECRET_KEY               sk_test_... to try it, sk_live_... for real money
     STRIPE_WEBHOOK_SECRET           whsec_..., from the webhook that points at <your address>/api/billing/webhook
     STRIPE_PRICE_PRO_MONTHLY        price_..., one recurring price per person for each plan and period
     STRIPE_PRICE_PRO_YEARLY
     STRIPE_PRICE_BUSINESS_MONTHLY
     STRIPE_PRICE_BUSINESS_YEARLY
   And for the TimeCard add-on, which isn't sold while these are missing:
     STRIPE_PRICE_TIMECARD_MONTHLY
     STRIPE_PRICE_TIMECARD_YEARLY
   Step by step: docs/plans/launch/notes/plans.md.
   ========================================================================= */
import Stripe from "stripe";

import { MAX_PEOPLE, type OnboardingProductId, type PaidPlanId, type PlanPeriod } from "@buildflow/shared";

export type BillingPlanId = PaidPlanId;
export type BillingPeriod = PlanPeriod;
/** What the payment page can sell: a plan, or an add-on beside it. */
export type Product = PaidPlanId | OnboardingProductId;

const secretKey = () => process.env.STRIPE_SECRET_KEY?.trim() || "";

/**
 * Another address for the payment service, for trying things out with a pretend one on this computer (test/support/pretendPayments.ts).
 * Only this computer's own addresses count, and never together with a key for real money: anything else would send customers' payments
 * to whoever wrote the setting.
 */
function pretendService(key: string): Pick<Stripe.StripeConfig, "host" | "port" | "protocol"> | undefined {
  const raw = process.env.STRIPE_API_BASE?.trim();
  if (!raw || /^(sk|rk)_live_/.test(key)) return undefined;
  try {
    const url = new URL(raw);
    if (!["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)) return undefined;
    return { host: url.hostname.replace(/^\[|\]$/g, ""), port: url.port || "80", protocol: "http" };
  } catch {
    return undefined;
  }
}

let cached: { from: string; stripe: Stripe } | null = null;

/** The payment service with this server's key, or null when there is none. */
export function getStripe(): Stripe | null {
  const key = secretKey();
  if (!key) return null;
  const from = `${key} ${process.env.STRIPE_API_BASE ?? ""}`;
  if (cached?.from !== from) cached = { from, stripe: new Stripe(key, { ...pretendService(key), timeout: 20_000 }) };
  return cached.stripe;
}

export function isBillingConfigured(): boolean {
  return secretKey() !== "";
}

/** Which mode the secret key implies — surfaced in the boot banner + status. */
export function billingMode(): "live" | "test" | "disabled" {
  const key = secretKey();
  if (!key) return "disabled";
  return /^(sk|rk)_live_/.test(key) ? "live" : "test";
}

const PRICE_ENV: Record<Product, Record<BillingPeriod, string>> = {
  pro: { monthly: "STRIPE_PRICE_PRO_MONTHLY", yearly: "STRIPE_PRICE_PRO_YEARLY" },
  business: { monthly: "STRIPE_PRICE_BUSINESS_MONTHLY", yearly: "STRIPE_PRICE_BUSINESS_YEARLY" },
  "time-cards": { monthly: "STRIPE_PRICE_TIMECARD_MONTHLY", yearly: "STRIPE_PRICE_TIMECARD_YEARLY" }
};
const products = Object.keys(PRICE_ENV) as Product[];
const planProducts: BillingPlanId[] = ["pro", "business"];
const periods: BillingPeriod[] = ["monthly", "yearly"];

export function priceIdFor(product: Product, period: BillingPeriod): string | undefined {
  return process.env[PRICE_ENV[product][period]]?.trim() || undefined;
}

/** What a price at the payment service stands for here. Undefined for one that isn't BuildFlow's. */
export function productForPrice(priceId: string | null | undefined): { product: Product; period: BillingPeriod } | undefined {
  if (!priceId) return undefined;
  for (const product of products) {
    for (const period of periods) if (priceIdFor(product, period) === priceId) return { product, period };
  }
  return undefined;
}

/** Which plans currently have a usable price. */
export function configuredPlans(): Record<BillingPlanId, boolean> {
  return {
    pro: Boolean(priceIdFor("pro", "monthly") || priceIdFor("pro", "yearly")),
    business: Boolean(priceIdFor("business", "monthly") || priceIdFor("business", "yearly"))
  };
}

const missingPrices = (of: readonly Product[]) =>
  of.flatMap((product) => periods.filter((period) => !priceIdFor(product, period)).map((period) => PRICE_ENV[product][period]));

/**
 * Whether somebody can really buy a plan here, from the button to the news that it was paid. Only then do free days run out and only then
 * is anything refused: a workspace must never be locked by a server that can't unlock it.
 */
export function paymentsReady(): boolean {
  return isBillingConfigured() && isWebhookConfigured() && missingPrices(planProducts).length === 0;
}

/** Whether this can be bought today, for both periods. */
export const sells = (product: Product): boolean => paymentsReady() && missingPrices([product]).length === 0;

export type CheckoutResult =
  { ok: true; url: string; id: string } | { ok: false; reason: "not_configured" | "price_not_configured"; message: string };

export type CheckoutRequest = {
  plan: Product;
  period: BillingPeriod;
  /** How many people to pay for. */
  seats: number;
  successUrl: string;
  cancelUrl: string;
  email?: string;
  /** The workspace it is for. A visitor on the public price page has none yet. */
  orgId?: string;
  /** The customer the payment service already knows for this workspace. */
  customerId?: string;
  /** The fewest people it can be bought for: those who are in the workspace. */
  atLeast?: number;
  /** The first payment waits until then (the free days). */
  freeUntil?: Date;
};

/** The payment service only accepts a later first payment when it is more than two days away. */
const SHORTEST_WAIT_MS = 49 * 60 * 60 * 1000;

export async function createCheckoutSession(args: CheckoutRequest): Promise<CheckoutResult> {
  const stripe = getStripe();
  if (!stripe) {
    return {
      ok: false,
      reason: "not_configured",
      message: "Paying isn't set up here yet, so nothing can be bought and nothing is charged."
    };
  }
  const price = priceIdFor(args.plan, args.period);
  if (!price) {
    console.error(`[billing] no price is set for ${args.plan} (${args.period}): ${PRICE_ENV[args.plan][args.period]}`);
    return { ok: false, reason: "price_not_configured", message: "This can't be bought yet. Please write to us and we'll sort it out." };
  }
  const atLeast = Math.max(1, Math.min(MAX_PEOPLE, Math.round(args.atLeast ?? 1)));
  const seats = Math.max(atLeast, Math.min(MAX_PEOPLE, Math.round(args.seats || 1)));
  // Both the session and what it creates carry the workspace: news about either one finds its way home by itself.
  const metadata = {
    planId: args.plan,
    period: args.period,
    seats: String(seats),
    ...(args.orgId ? { orgId: args.orgId } : {})
  };
  const waits = args.freeUntil && args.freeUntil.getTime() - Date.now() > SHORTEST_WAIT_MS;
  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    line_items: [{ price, quantity: seats, adjustable_quantity: { enabled: true, minimum: atLeast, maximum: MAX_PEOPLE } }],
    success_url: args.successUrl,
    cancel_url: args.cancelUrl,
    ...(args.customerId ? { customer: args.customerId } : args.email ? { customer_email: args.email } : {}),
    ...(args.orgId ? { client_reference_id: args.orgId } : {}),
    allow_promotion_codes: true,
    billing_address_collection: "auto",
    subscription_data: { metadata, ...(waits ? { trial_end: Math.floor(args.freeUntil!.getTime() / 1000) } : {}) },
    metadata
  });
  if (!session.url) return { ok: false, reason: "not_configured", message: "The payment page didn't open. Please try again." };
  return { ok: true, url: session.url, id: session.id };
}

export type PortalResult = { ok: true; url: string } | { ok: false; reason: "not_configured" | "price_not_configured"; message: string };

/** What the customer wants to do on the payment service's own pages. */
export type PortalErrand =
  /** Bills, the card, the address on the bill. */
  | { kind: "look" }
  /** Another plan, period or number of people: they see the difference in money there and confirm it. */
  | { kind: "change"; subscriptionId: string; itemId: string; to: Product; period: BillingPeriod; people: number }
  /** End it at the end of what is already paid. */
  | { kind: "end"; subscriptionId: string };

/** What the service's pages may do for a customer. Made once by the server, so that nobody has to click it together there. */
async function createPortalSettings(stripe: Stripe): Promise<string> {
  const byProduct = new Map<string, string[]>();
  for (const product of products) {
    for (const period of periods) {
      const priceId = priceIdFor(product, period);
      if (!priceId) continue;
      const price = await stripe.prices.retrieve(priceId);
      const of = typeof price.product === "string" ? price.product : price.product.id;
      byProduct.set(of, [...(byProduct.get(of) ?? []), priceId]);
    }
  }
  const settings = await stripe.billingPortal.configurations.create({
    features: {
      customer_update: { enabled: true, allowed_updates: ["email", "name", "address", "tax_id"] },
      invoice_history: { enabled: true },
      payment_method_update: { enabled: true },
      subscription_cancel: { enabled: true, mode: "at_period_end" },
      subscription_update: {
        enabled: true,
        default_allowed_updates: ["price", "quantity"],
        proration_behavior: "always_invoice",
        // Picking another plan during the free days doesn't end them.
        trial_update_behavior: "continue_trial",
        products: [...byProduct].map(([product, prices]) => ({ product, prices }))
      }
    }
  });
  return settings.id;
}

/** Remembers one text, wherever the caller keeps such things. */
export type Remembered = { read: () => string | null; write: (value: string) => void };

/** Opens the payment service's page for a customer. `settings` remembers which rules were made for it, so they are made only once. */
export async function createPortalSession(
  args: { customerId: string; returnUrl: string; doneUrl?: string; errand?: PortalErrand },
  settings?: Remembered
): Promise<PortalResult> {
  const stripe = getStripe();
  if (!stripe) return { ok: false, reason: "not_configured", message: "Paying isn't set up here yet." };
  const errand = args.errand ?? { kind: "look" };
  let configuration: string | undefined;
  if (settings) {
    // Other prices or another mode need other rules.
    const madeFor = [billingMode(), ...products.flatMap((product) => periods.map((period) => priceIdFor(product, period) ?? ""))].join(" ");
    const saved = settings.read();
    const known = saved ? (JSON.parse(saved) as { id: string; madeFor: string }) : null;
    if (known?.madeFor === madeFor) configuration = known.id;
    else {
      configuration = await createPortalSettings(stripe);
      settings.write(JSON.stringify({ id: configuration, madeFor }));
    }
  }
  const after_completion = { type: "redirect" as const, redirect: { return_url: args.doneUrl ?? args.returnUrl } };
  let flow_data: Stripe.BillingPortal.SessionCreateParams.FlowData | undefined;
  if (errand.kind === "change") {
    const price = priceIdFor(errand.to, errand.period);
    if (!price)
      return { ok: false, reason: "price_not_configured", message: "This can't be bought yet. Please write to us and we'll sort it out." };
    flow_data = {
      type: "subscription_update_confirm",
      after_completion,
      subscription_update_confirm: {
        subscription: errand.subscriptionId,
        items: [{ id: errand.itemId, price, quantity: errand.people }]
      }
    };
  } else if (errand.kind === "end") {
    flow_data = { type: "subscription_cancel", after_completion, subscription_cancel: { subscription: errand.subscriptionId } };
  }
  const session = await stripe.billingPortal.sessions.create({
    customer: args.customerId,
    return_url: args.returnUrl,
    ...(configuration ? { configuration } : {}),
    ...(flow_data ? { flow_data } : {})
  });
  return { ok: true, url: session.url };
}

export function isWebhookConfigured(): boolean {
  return isBillingConfigured() && Boolean(process.env.STRIPE_WEBHOOK_SECRET?.trim());
}

/** Verify + parse a Stripe webhook. Throws if the signature/secret is bad — the
 *  route turns that into a 400 so Stripe retries. */
export function constructWebhookEvent(rawBody: Buffer, signature: string | undefined): Stripe.Event {
  const stripe = getStripe();
  if (!stripe) throw new Error("Stripe is not configured");
  const secret = process.env.STRIPE_WEBHOOK_SECRET?.trim();
  if (!secret) throw new Error("STRIPE_WEBHOOK_SECRET is not set");
  if (!signature) throw new Error("Missing Stripe-Signature header");
  return stripe.webhooks.constructEvent(rawBody, signature, secret);
}

/** Boot banner — one line at startup so the operator knows if billing is live. */
export function reportBillingStatus(): void {
  const mode = billingMode();
  if (mode === "disabled") {
    console.warn(
      '💳 Billing: NOT CONFIGURED — STRIPE_SECRET_KEY is unset. Pricing plans display and the checkout endpoints respond "not configured" (no charges possible). Add STRIPE_SECRET_KEY + price IDs in server/.env to accept subscriptions.'
    );
    return;
  }
  const missing = [...missingPrices(planProducts), ...(isWebhookConfigured() ? [] : ["STRIPE_WEBHOOK_SECRET"])];
  if (missing.length) {
    console.warn(
      `💳 Billing: ${mode.toUpperCase()} MODE — NOT READY. Still missing: ${missing.join(", ")}. Until all of it is set nothing can be bought, no free days run out and nothing is locked.`
    );
    return;
  }
  const addOn = missingPrices(["time-cards"]);
  console.log(
    `💳 Billing: ${mode.toUpperCase()} MODE — ready. ${addOn.length ? `The TimeCard add-on isn't sold: ${addOn.join(", ")} missing.` : "Every price is set."}`
  );
}
