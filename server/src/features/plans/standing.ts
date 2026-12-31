/**
 * Where a workspace stands: free days left, which plan, reading only or not, how many people fit.
 *
 * Nothing about it is stored. It is worked out each time from four facts: when the workspace was set up, since when payments are on,
 * what the payment service last said about this workspace, and what the Owner picked. So there is no clock to forget and no state that can
 * drift from what was paid.
 *
 * The rule that matters most: while payments aren't ready (billing.ts, paymentsReady), everything is open and nothing ever ends.
 */
import {
  FREE_DAYS,
  PLANS,
  daysUntil,
  onboardingProductOptions,
  planOptions,
  type BillingStatus,
  type OnboardingProductId,
  type PlanId,
  type PlanPurchase,
  type PlanStanding,
  type PlanPeriod
} from "@buildflow/shared";
import { billingMode, paymentsReady, sells, type Remembered } from "../../billing.js";
import { DEMO_ACCOUNT_EMAIL, DEMO_ORG_ID, type BuildFlowStore, type SubscriptionRow } from "../../database.js";
import type { StoreManager } from "../../stores.js";

const DAY_MS = 24 * 60 * 60 * 1000;

/** A row of `subscriptions` with what features/plans/tables.ts added to it. */
export type Purchase = SubscriptionRow & {
  orgId: string | null;
  product: string | null;
  livemode: number | null;
  endsAt: string | null;
  endedAt: string | null;
  endedBecause: string | null;
  newsAt: number | null;
  newsRank: number | null;
};

/** The payment service's words for "this is running", the last one with a payment that failed and is tried again. */
const RUNNING = new Set(["active", "trialing", "past_due"]);
export const isRunning = (row: Pick<Purchase, "status">) => RUNNING.has(row.status ?? "");
const hasEnded = (row: Pick<Purchase, "status">) => ["canceled", "unpaid", "paused"].includes(row.status ?? "");

/** The only things the free days and the plan need to know about a workspace's own file. */
export type WorkspacePick = Pick<BuildFlowStore, "workspaceSetup" | "onboardingCompletedAt">;

export class Plans {
  constructor(
    private readonly main: BuildFlowStore,
    private readonly stores: Pick<StoreManager, "getOrgStore">
  ) {
    // Payments count from the moment the server starts with them, not from the first visitor after it.
    this.paymentsOnSince();
  }

  /* ── small facts that outlive a restart ─────────────────────────────────── */

  fact(key: string): Remembered & { forget: () => void } {
    return {
      read: () => this.main.get<{ value: string }>("SELECT value FROM plan_facts WHERE key = ?", [key])?.value ?? null,
      write: (value) => {
        this.main.run("INSERT OR REPLACE INTO plan_facts (key, value, updatedAt) VALUES (?, ?, ?)", [key, value, new Date().toISOString()]);
        this.main.flush();
      },
      forget: () => {
        this.main.run("DELETE FROM plan_facts WHERE key = ?", [key]);
        this.main.flush();
      }
    };
  }

  /**
   * Since when people can pay here, or null while they can't. Every workspace that exists at that moment gets its free days from then.
   * Going from trying it out (test mode) to real money counts as switching on, and so does switching off and on again.
   */
  paymentsOnSince(): Date | null {
    const mode = paymentsReady() ? billingMode() : "off";
    const fact = this.fact("payments");
    const raw = fact.read();
    const saved = raw ? (JSON.parse(raw) as { mode: string; since: string }) : { mode: "off", since: "" };
    if (saved.mode === mode) return mode === "off" ? null : new Date(saved.since);
    const since = new Date();
    fact.write(JSON.stringify({ mode, since: since.toISOString() }));
    return mode === "off" ? null : since;
  }

  /* ── what was bought ────────────────────────────────────────────────────── */

  /** Everything this workspace bought, the newest first. Things from the test mode don't count once it is about real money. */
  purchases(orgId: string): Purchase[] {
    const rows = this.main.all<Purchase>("SELECT * FROM subscriptions WHERE orgId = ? ORDER BY createdAt DESC, id", [orgId]);
    return billingMode() === "live" ? rows.filter((row) => row.livemode === 1) : rows;
  }

  /** The plan that is running, if there is one. Of two (bought at the same moment in two windows) the bigger one counts. */
  runningPlan(orgId: string): Purchase | undefined {
    const size = (row: Purchase) => planOptions.indexOf(row.planId as PlanId);
    return this.purchases(orgId)
      .filter((row) => row.product === "plan" && isRunning(row))
      .sort((a, b) => size(b) - size(a))[0];
  }

  runningAddOn(orgId: string, addOn: OnboardingProductId): Purchase | undefined {
    return this.purchases(orgId).find((row) => row.product === addOn && isRunning(row));
  }

  /**
   * A visitor can buy on the public price page before there is a workspace. Such a plan belongs to the Owner whose confirmed email it was
   * bought with, and it goes to the workspace their login was made in.
   */
  private claim(orgId: string) {
    const unowned =
      this.main.get<{ n: number }>("SELECT COUNT(*) AS n FROM subscriptions WHERE orgId IS NULL AND email IS NOT NULL")?.n ?? 0;
    if (unowned === 0) return;
    const owner = this.main.accountsForOrg(orgId).find((account) => account.role === "owner" && account.orgId === orgId);
    if (!owner?.emailVerifiedAt) return;
    const mine = this.main.all<{ id: string }>("SELECT id FROM subscriptions WHERE orgId IS NULL AND lower(email) = ?", [
      owner.email.toLowerCase()
    ]);
    if (mine.length === 0) return;
    for (const { id } of mine) this.main.run("UPDATE subscriptions SET orgId = ? WHERE id = ?", [orgId, id]);
    this.main.flush();
  }

  /* ── people ─────────────────────────────────────────────────────────────── */

  /** Logins in the workspace, and people who were invited and aren't here yet. Crew names without a login don't count. */
  people(orgId: string): { used: number; invited: number } {
    return { used: this.main.accountsForOrg(orgId).length, invited: this.main.openInvites(orgId).length };
  }

  /** The demo is everybody's, and so is a workspace made while looking at it: they never end, count nothing and can't buy anything. */
  isDemo(orgId: string): boolean {
    return orgId === DEMO_ORG_ID || this.main.accountsForOrg(orgId).some((account) => account.email === DEMO_ACCOUNT_EMAIL);
  }

  /* ── the answer ─────────────────────────────────────────────────────────── */

  /** The same, when the workspace's own file isn't at hand (a link in an email, a page outside the workspace). */
  async of(orgId: string): Promise<PlanStanding> {
    return this.standing(orgId, await this.stores.getOrgStore(orgId));
  }

  standing(orgId: string, workspace: WorkspacePick): PlanStanding {
    const everyAddOn = onboardingProductOptions.map((option) => option.id);
    const count = this.people(orgId);
    const wish = workspace.workspaceSetup().selectedPlan;
    const base = {
      wish,
      plan: null,
      locked: false,
      freeUntil: null,
      daysLeft: 0,
      people: { ...count, limit: null, room: null, full: false, why: null },
      addOns: everyAddOn,
      bought: null,
      boughtAddOns: {},
      ended: null,
      sells: { pro: sells("pro"), business: sells("business"), "time-cards": sells("time-cards") },
      test: billingMode() === "test"
    } satisfies Omit<PlanStanding, "state">;

    const since = this.paymentsOnSince();
    if (!since || this.isDemo(orgId)) return { ...base, state: "open" };

    this.claim(orgId);
    const now = Date.now();
    const freeUntil = this.freeUntil(orgId, workspace, since, now);
    const daysLeft = daysUntil(freeUntil, now);
    const free = daysLeft > 0 ? { freeUntil, daysLeft } : {};

    const running = this.runningPlan(orgId);
    const boughtAddOns: PlanStanding["boughtAddOns"] = {};
    for (const id of everyAddOn) {
      const row = this.runningAddOn(orgId, id);
      if (row) boughtAddOns[id] = purchaseOf(row);
    }

    // What counts once the free days are over; during them it already shows what was picked.
    let state: PlanStanding["state"];
    let plan: PlanId | null;
    let ended: PlanStanding["ended"] = null;
    if (running) {
      plan = running.planId as PlanId;
      state = plan === "enterprise" ? "arranged" : running.status === "past_due" ? "past_due" : "paid";
    } else {
      const last = this.purchases(orgId).find((row) => row.product === "plan" && hasEnded(row));
      if (last) {
        ended = {
          plan: last.planId as PlanId,
          at: last.endedAt ?? last.updatedAt,
          because: last.endedBecause === "unpaid" ? "unpaid" : "asked"
        };
      }
      if (daysLeft > 0) [state, plan] = ["trial", null];
      // Somebody who had a plan, or picked Free, goes on with Free. Everybody else is asked.
      else if (ended || wish === "free") [state, plan] = ["free", "free"];
      else [state, plan] = ["choose", null];
    }

    const everythingOpen = daysLeft > 0;
    const addOns = everyAddOn.filter((id) => everythingOpen || boughtAddOns[id] || (plan && PLANS[plan].includes.includes(id)));
    const limit = everythingOpen || !plan ? null : peopleLimit(plan, running, boughtAddOns);
    const locked = state === "choose";
    const room = locked ? 0 : limit === null ? null : Math.max(0, limit - count.used - count.invited);
    return {
      ...base,
      ...free,
      state,
      plan,
      ended,
      locked,
      addOns,
      bought: running ? purchaseOf(running) : null,
      boughtAddOns,
      people: {
        ...count,
        limit,
        room,
        // Whoever has an old invite to a locked workspace waits with everybody else.
        full: locked || (limit !== null && count.used >= limit),
        why: room === 0 ? whyFull(plan, limit, running, count.invited) : null
      }
    };
  }

  /** The free days: from the latest of being made, being set up, and payments being switched on. */
  private freeUntil(orgId: string, workspace: WorkspacePick, since: Date, now: number): string {
    const made = Date.parse(this.main.getOrg(orgId)?.createdAt ?? "") || 0;
    // Not set up yet: the days haven't begun. Somebody who signs up and comes back weeks later still gets all of them.
    const setUp = Date.parse(workspace.onboardingCompletedAt() ?? "") || now;
    return new Date(Math.max(made, setUp, since.getTime()) + FREE_DAYS * DAY_MS).toISOString();
  }

  /** The label the admin tools read on the workspace's record: what it is on, not what was wished for. */
  label(orgId: string, standing: PlanStanding) {
    const label = PLANS[standing.plan ?? "free"].name;
    if (this.main.getOrg(orgId)?.plan !== label) this.main.updateOrgPlan(orgId, label);
  }
}

function purchaseOf(row: Purchase): PlanPurchase {
  return {
    period: row.period === "monthly" || row.period === "yearly" ? (row.period as PlanPeriod) : null,
    people: row.seats,
    failed: row.status === "past_due",
    renewsAt: row.endsAt ? null : row.currentPeriodEnd,
    endsAt: row.endsAt
  };
}

/** The fewest anything that is paid by the person was paid for: an add-on is for everybody in the workspace, so it counts too. */
function peopleLimit(plan: PlanId, running: Purchase | undefined, addOns: PlanStanding["boughtAddOns"]): number | null {
  const { people, includes } = PLANS[plan];
  const limits = people === "paid" ? [running?.seats ?? null] : [people];
  for (const [id, bought] of Object.entries(addOns)) {
    if (!includes.includes(id as OnboardingProductId)) limits.push(bought.people);
  }
  const counted = limits.filter((limit): limit is number => limit !== null);
  return counted.length > 0 ? Math.min(...counted) : null;
}

/** The one word older parts of the page read. */
export function billingStatusOf(standing: PlanStanding): BillingStatus {
  if (standing.state === "arranged") return "enterprise";
  if (standing.state === "paid" || standing.state === "past_due") return "active";
  if (standing.state === "choose") return "trial_expired";
  return standing.state === "trial" ? "trial" : "free";
}

/** Why nobody more fits, and what helps. */
function whyFull(plan: PlanId | null, limit: number | null, running: Purchase | undefined, invited: number): string {
  if (!plan || limit === null) return "The free days are over. Once a plan is picked, people can be invited again.";
  const people = `${limit} ${limit === 1 ? "person" : "people"}`;
  const waiting = invited > 0 ? " Open invites hold a place too." : "";
  if (plan === "free" && limit === PLANS.free.people) return `Free is for up to ${people}.${waiting} With Pro there is room for more.`;
  const what = plan !== "free" && running?.seats === limit ? `${PLANS[plan].name} is` : "TimeCard is";
  return `${what} paid for ${people}.${waiting} More can be added in Settings, Billing.`;
}
