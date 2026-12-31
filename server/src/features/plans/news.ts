/**
 * News from the payment service, and what it changes here.
 *
 * It comes in two ways: the service calls us (the webhook), and we ask it ourselves when somebody comes back from the payment page, so
 * that the page can say what happened without waiting for the call.
 *
 * The calls can come twice, late, and in the wrong order. Three rules make that harmless:
 * - a call that was used once is remembered by its id and never used again;
 * - every row remembers when its newest news happened, and older news is dropped;
 * - two pieces of news from the same second that can't be put in order aren't guessed at: the service is asked how things are now.
 * If anything goes wrong on the way, the webhook answers with an error and the service sends the same call again later.
 */
import type Stripe from "stripe";
import { ADD_ONS, PLANS, planOptions, type PlanId } from "@buildflow/shared";
import { getStripe, productForPrice } from "../../billing.js";
import type { BuildFlowStore } from "../../database.js";
import { isRunning, type Plans, type Purchase } from "./standing.js";

/** How far along a kind of news is, for two from the same second. An answer to our own question stands between the last two. */
const RANK: Record<string, number> = {
  "customer.subscription.created": 1,
  "customer.subscription.updated": 2,
  "customer.subscription.deleted": 4
};
const ASKED = 3;

/** Calls are sent again for three days at most. Remembering them for a month is plenty. */
const REMEMBER_MS = 30 * 24 * 60 * 60 * 1000;

const iso = (seconds: number | null | undefined) => (seconds ? new Date(seconds * 1000).toISOString() : null);
const idOf = (thing: string | { id: string } | null | undefined) => (typeof thing === "string" ? thing : (thing?.id ?? null));

type Columns = Partial<Omit<Purchase, "id" | "createdAt" | "updatedAt" | "raw">>;

export class PlanNews {
  constructor(
    private readonly main: BuildFlowStore,
    private readonly plans: Plans
  ) {}

  /** Uses one call from the service. Safe to run again with the same one. Throws when it couldn't be used, so that it is sent again. */
  async hear(event: Stripe.Event): Promise<void> {
    if (this.main.get("SELECT id FROM plan_news WHERE id = ?", [event.id])) return;
    if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
      this.linkSession(event.data.object as Stripe.Checkout.Session);
    } else if (event.type in RANK) {
      await this.subscription(event.data.object as Stripe.Subscription, event.created, RANK[event.type]);
    } else {
      return; // nothing we act on, so nothing to remember
    }
    this.main.run("INSERT OR IGNORE INTO plan_news (id, type, heardAt) VALUES (?, ?, ?)", [event.id, event.type, new Date().toISOString()]);
    this.main.run("DELETE FROM plan_news WHERE heardAt < ?", [new Date(Date.now() - REMEMBER_MS).toISOString()]);
    this.main.flush();
  }

  /** Asks the service how a purchase stands now, and keeps the answer. */
  async ask(subscriptionId: string): Promise<Purchase | undefined> {
    const stripe = getStripe();
    if (!stripe) return undefined;
    await this.keep(subscriptionId, () => stripe.subscriptions.retrieve(subscriptionId));
    return this.row(subscriptionId);
  }

  /** Asks something about a purchase, or does something with it, and keeps what the service answers. */
  async keep(subscriptionId: string, ask: () => Promise<Stripe.Response<Stripe.Subscription>>): Promise<Stripe.Subscription> {
    const heard = this.row(subscriptionId)?.newsAt ?? 0;
    const answer = await ask();
    // The time on the service's own clock: its news is dated by that one, and this computer's may be ahead. Its clocks don't always
    // agree among themselves, so an answer is never taken for older than the news that was here before the question.
    const answeredAt = Date.parse(String(answer.lastResponse?.headers?.date ?? "")) || Date.now();
    await this.subscription(answer, Math.max(heard, Math.floor(answeredAt / 1000)), ASKED);
    this.main.flush();
    return answer;
  }

  private row(id: string): Purchase | undefined {
    return this.main.get<Purchase>("SELECT * FROM subscriptions WHERE id = ?", [id]);
  }

  /**
   * Somebody finished the payment page. This says which workspace and which email a purchase belongs to. How the purchase itself stands
   * comes with its own news, so a row that already has some keeps it.
   */
  linkSession(session: Stripe.Checkout.Session) {
    const id = idOf(session.subscription) ?? session.id;
    const product = productOf(session.metadata?.planId);
    const known = this.row(id);
    if (!known && !product) return; // sold by somebody else with the same account
    this.save(id, {
      orgId: session.client_reference_id ?? session.metadata?.orgId ?? known?.orgId ?? null,
      customerId: idOf(session.customer) ?? known?.customerId ?? null,
      email: session.customer_details?.email ?? session.customer_email ?? known?.email ?? null,
      ...(known?.status || !product
        ? {}
        : {
            ...product,
            period: session.metadata?.period ?? null,
            seats: session.metadata?.seats ? Number(session.metadata.seats) : null,
            // "unpaid": finished there, and the bank answers later. Its own news will say when it runs.
            status: session.payment_status === "unpaid" ? "incomplete" : "active",
            livemode: session.livemode ? 1 : 0
          })
    });
  }

  private async subscription(sub: Stripe.Subscription, at: number, rank: number): Promise<void> {
    const item = sub.items?.data?.[0];
    const sold = productForPrice(item?.price?.id);
    // The price says best what it is; what was written on it at the time helps when a price was replaced since, and for Enterprise.
    const product = productOf(sold?.product ?? sub.metadata?.planId);
    if (!product) return;

    const known = this.row(sub.id);
    if (known?.newsAt) {
      if (at < known.newsAt) return;
      if (at === known.newsAt) {
        // The first news about a purchase is older than anything else said in the same second.
        if (rank === RANK["customer.subscription.created"]) return;
        // Two changes in one second: no telling which was last.
        if (rank === RANK["customer.subscription.updated"] && (known.newsRank ?? 0) >= rank) {
          await this.ask(sub.id);
          return;
        }
      }
    }
    // Ended is ended: the service starts a new one instead of waking an old one up.
    if (known?.status === "canceled" && sub.status !== "canceled") return;

    const running = isRunning(sub);
    // An account that is set to an older version of the service sends the period on the purchase itself instead of on its line.
    const paidUntil = item?.current_period_end ?? (sub as { current_period_end?: number }).current_period_end ?? null;
    const ends = sub.cancel_at ?? (sub.cancel_at_period_end ? paidUntil : null);
    this.save(sub.id, {
      ...product,
      orgId: sub.metadata?.orgId || known?.orgId || null,
      customerId: idOf(sub.customer) ?? known?.customerId ?? null,
      priceId: item?.price?.id ?? null,
      period: sold?.period ?? sub.metadata?.period ?? known?.period ?? null,
      seats: item?.quantity ?? known?.seats ?? null,
      status: sub.status,
      currentPeriodEnd: iso(paidUntil) ?? known?.currentPeriodEnd ?? null,
      livemode: sub.livemode ? 1 : 0,
      endsAt: running ? iso(ends) : null,
      endedAt: running ? null : iso(sub.ended_at ?? sub.canceled_at ?? at),
      endedBecause: running
        ? null
        : ["unpaid", "paused"].includes(sub.status) || sub.cancellation_details?.reason === "payment_failed"
          ? "unpaid"
          : "asked",
      newsAt: at,
      newsRank: rank
    });
    await this.settle(sub.id);
  }

  /** What follows from it: the label on the workspace, and no paying twice for an add-on that the new plan holds. */
  private async settle(subscriptionId: string): Promise<void> {
    const orgId = this.row(subscriptionId)?.orgId;
    if (!orgId || !this.main.getOrg(orgId)) return;
    const standing = await this.plans.of(orgId);
    this.plans.label(orgId, standing);
    const stripe = getStripe();
    if (!stripe || !standing.plan) return;
    for (const id of Object.keys(ADD_ONS) as (keyof typeof ADD_ONS)[]) {
      const extra = this.plans.runningAddOn(orgId, id);
      if (!extra || !PLANS[standing.plan].includes.includes(id)) continue;
      try {
        // What was already paid for the rest of the month comes back as credit on the next bill.
        await this.keep(extra.id, () => stripe.subscriptions.cancel(extra.id, { prorate: true }));
      } catch (error) {
        // It isn't worth refusing the news about the plan for; the next news about either tries again.
        console.error(`[plans] could not end the separate ${id} of ${orgId}:`, error instanceof Error ? error.message : error);
      }
    }
  }

  private save(id: string, columns: Columns) {
    const now = new Date().toISOString();
    if (!this.row(id)) this.main.run("INSERT INTO subscriptions (id, createdAt, updatedAt) VALUES (?, ?, ?)", [id, now, now]);
    const names = Object.keys(columns) as (keyof Columns)[];
    this.main.run(`UPDATE subscriptions SET ${names.map((name) => `${name} = ?`).join(", ")}, updatedAt = ? WHERE id = ?`, [
      ...names.map((name) => columns[name] ?? null),
      now,
      id
    ]);
  }
}

/** The two columns that say what was bought, or null when it isn't something BuildFlow sells. */
function productOf(id: string | null | undefined): { product: string; planId: string } | null {
  if (!id) return null;
  if (id in ADD_ONS) return { product: id, planId: id };
  if (id !== "free" && (planOptions as readonly string[]).includes(id)) return { product: "plan", planId: id as PlanId };
  return null;
}
