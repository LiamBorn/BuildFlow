/**
 * The plans: what each one costs, how many people it is for and what it holds. The only place these numbers live.
 *
 * The server (features/plans) charges and refuses by this table, and Settings › Billing shows it. To change a price: change it here AND
 * at the payment service, because the amount that is really charged is the one stored there (server/src/billing.ts names the settings).
 */
import type { OnboardingProductId, PlanId } from "./index";

/** People Free is for. */
export const FREE_PEOPLE = 5;

/** Days with everything open, for every workspace, the second and third one too. After them it is Free or a paid plan. */
export const FREE_DAYS = 14;

/** What paying for a whole year saves. */
export const YEARLY_SAVING = 0.2;

export const planPeriods = ["monthly", "yearly"] as const;
export type PlanPeriod = (typeof planPeriods)[number];

/** The plans the payment page sells. Free costs nothing, and Enterprise is agreed with each customer. */
export const paidPlanIds = ["pro", "business"] as const satisfies readonly PlanId[];
export type PaidPlanId = (typeof paidPlanIds)[number];

/** The most people one plan can be bought for on the payment page. */
export const MAX_PEOPLE = 1000;

export type PlanRow = {
  id: PlanId;
  name: string;
  /** Dollars for one person and one month, paid by the month. Null: agreed with each customer. */
  monthly: number | null;
  /** People who may be in a workspace. "paid": as many as are paid for. Null: no limit. */
  people: number | "paid" | null;
  /** Add-ons that are part of the plan and cost nothing more. */
  includes: readonly OnboardingProductId[];
  /** What the plan holds, in short lines. Only what the program does today. */
  points: readonly string[];
};

export const PLANS: Record<PlanId, PlanRow> = {
  free: {
    id: "free",
    name: "Free",
    monthly: 0,
    people: FREE_PEOPLE,
    includes: [],
    points: [`Up to ${FREE_PEOPLE} people`, "The schedule, field updates and reports"]
  },
  pro: {
    id: "pro",
    name: "Pro",
    monthly: 20,
    people: "paid",
    includes: [],
    points: ["As many people as you need", "Everything in Free", "TimeCard as an extra"]
  },
  business: {
    id: "business",
    name: "Business",
    monthly: 48,
    people: "paid",
    includes: ["time-cards"],
    points: ["As many people as you need", "Everything in Pro", "TimeCard included"]
  },
  enterprise: {
    id: "enterprise",
    name: "Enterprise",
    monthly: null,
    people: null,
    includes: ["time-cards"],
    points: ["Everything in Business", "Price and people agreed with you"]
  }
};

export type AddOnRow = {
  id: OnboardingProductId;
  name: string;
  /** Dollars for one person and one month, paid by the month. */
  monthly: number;
  does: string;
};

export const ADD_ONS: Record<OnboardingProductId, AddOnRow> = {
  "time-cards": {
    id: "time-cards",
    name: "TimeCard",
    monthly: 8,
    does: "Log crew hours against jobs and approve them for payroll."
  }
};

/** What one person costs for one month: 20, or 16 when the year is paid at once. Null when there is no list price. */
export function pricePerPerson(id: PlanId | OnboardingProductId, period: PlanPeriod): number | null {
  const monthly = id in PLANS ? PLANS[id as PlanId].monthly : ADD_ONS[id as OnboardingProductId].monthly;
  if (monthly === null) return null;
  return period === "yearly" ? Math.round(monthly * (1 - YEARLY_SAVING) * 100) / 100 : monthly;
}

/** What is paid each time: every month, or once a year for twelve months. */
export function priceTotal(id: PlanId | OnboardingProductId, period: PlanPeriod, people: number): number | null {
  const each = pricePerPerson(id, period);
  if (each === null) return null;
  return Math.round(each * Math.max(1, people) * (period === "yearly" ? 12 : 1) * 100) / 100;
}

/** "$48", "$38.40": cents only when there are any. */
export function dollars(amount: number): string {
  const whole = Number.isInteger(amount);
  return `$${amount.toLocaleString("en-US", { minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: 2 })}`;
}

export const isPaidPlan = (id: string | null | undefined): id is PaidPlanId => (paidPlanIds as readonly string[]).includes(id ?? "");

/**
 * Where a workspace stands. The server works it out (features/plans/standing.ts), and the page only shows it.
 *
 * open      Payments aren't set up on this server. Everything works, nothing ends, nothing is counted.
 * trial     The free days.
 * choose    The free days are over and no plan was picked: reading only, until the Owner picks one.
 * free      On Free: picked, or because a paid plan ended.
 * paid      A paid plan. During the free days it is already picked and isn't charged yet.
 * past_due  A paid plan whose last payment failed. Everything goes on while the payment service tries again.
 * arranged  Enterprise.
 */
export type PlanState = "open" | "trial" | "choose" | "free" | "paid" | "past_due" | "arranged";

/** Something bought at the payment service: the plan, or an add-on beside it. */
export type PlanPurchase = {
  period: PlanPeriod | null;
  /** How many people are paid for. */
  people: number | null;
  /** The last payment failed. */
  failed: boolean;
  /** The next payment, or null once it was told to end. */
  renewsAt: string | null;
  /** The day it ends, when it was told to end. It works until then. */
  endsAt: string | null;
};

export type PlanStanding = {
  state: PlanState;
  /** Reading only. The server refuses every change that isn't about paying, leaving or oneself. */
  locked: boolean;
  /** The plan that counts now. Null while everything is open, in the free days, and while nothing is picked. */
  plan: PlanId | null;
  /** What somebody picked without having paid for it. "free" takes effect by itself when the free days are over. */
  wish: PlanId | null;
  /** When the free days end. Null when nothing ends (payments aren't set up) or they are over. */
  freeUntil: string | null;
  /** Free days left, today included. 0 when there are none. */
  daysLeft: number;
  people: {
    /** Logins in the workspace. */
    used: number;
    /** Invited and not here yet. */
    invited: number;
    /** Null: no limit. */
    limit: number | null;
    /** How many more can be invited: open invites already hold a place. Null: no limit. */
    room: number | null;
    /** Nobody more can join, not even with an invite. */
    full: boolean;
    /** When there is no room: why, and what helps. In words for the page. */
    why: string | null;
  };
  /** The add-ons that can be used now. Reading what is in them always goes on. */
  addOns: OnboardingProductId[];
  /** What was bought: the plan's, and each add-on's own. */
  bought: PlanPurchase | null;
  boughtAddOns: Partial<Record<OnboardingProductId, PlanPurchase>>;
  /** The last paid plan, when it ended and there is none now. */
  ended: { plan: PlanId; at: string; because: "asked" | "unpaid" } | null;
  /** What the payment page can sell today. Everything false while payments aren't set up. */
  sells: Record<PaidPlanId | OnboardingProductId, boolean>;
  /** The payment service is in its test mode: nothing real is charged. */
  test: boolean;
};

/** What came of a trip to the payment page. */
export type PaymentOutcome =
  /** Bought: the plan or add-on is on. */
  | "bought"
  /** Finished there, but the bank hasn't answered yet. */
  | "waiting"
  /** The plan, the period or the number of people changed. */
  | "changed"
  /** It was told to end, and works until then. */
  | "ending"
  /** Nothing was paid and nothing changed: they went back, or the card didn't go through. */
  | "nothing"
  /** They looked at bills or changed the card. */
  | "looked";

export type PaymentReturn = {
  outcome: PaymentOutcome;
  /** What the trip was about. Null when it isn't known any more. */
  about: PaidPlanId | OnboardingProductId | null;
  standing: PlanStanding;
};

/** The server's answer when something needs a plan: status 402 and one of these codes. */
export const PLAN_NEEDED = "plan_needed";
export const ADD_ON_NEEDED = "add_on_needed";
export const WORKSPACE_FULL = "workspace_full";

/** Whole free days left until `freeUntil`, the day that has begun included. */
export function daysUntil(freeUntil: string | null, now: number): number {
  if (!freeUntil) return 0;
  return Math.max(0, Math.ceil((Date.parse(freeUntil) - now) / 86_400_000));
}
