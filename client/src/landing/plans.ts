/**
 * What the public pages say about the plans, and the only place they get a price or a limit from.
 *
 * Every plan runs the same program: they differ in how many people they are for, in TimeCard and in
 * price, and that is all that is said here (2026-12-31). The numbers are the ones below; when the
 * shared table of plans (shared/src/plans.ts) is there, they come from it and nothing else here has
 * to change, because every sentence is made from them.
 */
import { BriefcaseBusiness, Building2, CheckCircle2, PlayCircle, type LucideIcon } from "lucide-react";
import { MAIN_CTA } from "./cta";

export type ProductTone = "blue" | "orange" | "green" | "red" | "violet" | "teal" | "gray" | "yellow";
export type ProductPlanId = "free" | "pro" | "business" | "enterprise";
export type BillingPeriod = "monthly" | "yearly";

/** Dollars for one person and one month, paid by the month. Enterprise is agreed with each customer. */
export const PLAN_PRICES: Record<ProductPlanId, number | null> = { free: 0, pro: 20, business: 25, enterprise: null };
/** What paying for a whole year saves. */
export const YEARLY_DISCOUNT = 0.2;
/** People Free is for. */
export const FREE_PLAN_SEATS = 5;
/** Days with everything open, before Free or a paid plan is picked. */
export const FREE_DAYS = 14;
/** TimeCard on Free and Pro: dollars for one person and one month. */
export const TIMECARD_PRICE = 8;

export function formatPlanUsd(value: number): string {
  return Number.isInteger(value) ? `$${value.toLocaleString()}` : `$${value.toFixed(2)}`;
}
/** What one person costs for one month in this billing period; null for Enterprise. */
export const planRate = (id: ProductPlanId, period: BillingPeriod): number | null => {
  const monthly = PLAN_PRICES[id];
  if (monthly === null) return null;
  return period === "yearly" ? Math.round(monthly * (1 - YEARLY_DISCOUNT) * 100) / 100 : monthly;
};
const usd = (id: "pro" | "business", period: BillingPeriod = "monthly") => formatPlanUsd(planRate(id, period) ?? 0);

/** What Business costs less than Pro with TimeCard beside it, for one person and one month. */
export const BUSINESS_SAVES = (PLAN_PRICES.pro ?? 0) + TIMECARD_PRICE - (PLAN_PRICES.business ?? 0);
/** One sentence, and none when there is nothing to save. */
export const BUSINESS_SAVES_TEXT =
  BUSINESS_SAVES > 0
    ? ` Paid by the month, Business is ${formatPlanUsd(BUSINESS_SAVES)} less per person than Pro and TimeCard bought apart.`
    : "";

export type ProductPlan = {
  id: ProductPlanId;
  name: string;
  /** Who it is for, in one short line. */
  detail: string;
  price: string;
  priceMonthly: number | null;
  priceNote: string;
  /** The words on the plan's own button. */
  cta: string;
  icon: LucideIcon;
  tone: ProductTone;
  recommended?: boolean;
  /** "Label: what it means". The label alone is shown where there is little room. */
  features: string[];
  heroTitle: string;
  heroCopy: string;
  /** Under the price, on the plan's own page. */
  blurb: string;
  badge: string;
  finalCta: string;
  upgradeCopy: string;
};

/** What the program does, in every plan. */
const EVERY_PLAN = [
  "The whole schedule: Schedule, Month, Kanban and Gantt, with no limit on jobs or projects",
  "Conflict warnings: double-booked crews, crews that are too small, missing materials and machines in the shop",
  "Field updates: a status, a note, photos and a percent complete, from any phone with a browser",
  "Weather and early warnings: the week's forecast at your job sites, and the jobs that are falling behind",
  "Materials and equipment: every delivery and every machine in one list",
  "Reports: planned and actual hours, backlog and utilization, with CSV files to take away",
  "Schedule import: Primavera P6 and Microsoft Project files",
  "Crew calendar links: a link per crew that a phone's calendar can follow"
];

export const productPlans: ProductPlan[] = [
  {
    id: "free",
    name: "Free",
    detail: `For up to ${FREE_PLAN_SEATS} people`,
    price: "$0",
    priceMonthly: PLAN_PRICES.free,
    priceNote: "Per user / month",
    cta: MAIN_CTA.label,
    icon: PlayCircle,
    tone: "blue",
    features: [`Up to ${FREE_PLAN_SEATS} people: Owner, Admins and Members, each with their own login`, ...EVERY_PLAN],
    heroTitle: "Run your schedule for free.",
    heroCopy: `The whole schedule, field updates and reports for a team of up to ${FREE_PLAN_SEATS}. It costs nothing, and you don't need a card.`,
    blurb: `Everything a small crew needs to plan the week, for up to ${FREE_PLAN_SEATS} people.`,
    badge: `Up to ${FREE_PLAN_SEATS} people`,
    finalCta: "Start free, and move up when the team grows.",
    upgradeCopy: `Every plan runs the same program. When there are more than ${FREE_PLAN_SEATS} of you, Pro takes as many people as you need.`
  },
  {
    id: "pro",
    name: "Pro",
    detail: `For teams of more than ${FREE_PLAN_SEATS}`,
    price: formatPlanUsd(PLAN_PRICES.pro ?? 0),
    priceMonthly: PLAN_PRICES.pro,
    priceNote: "Per user / month",
    cta: MAIN_CTA.label,
    icon: CheckCircle2,
    tone: "green",
    features: ["As many people as you need: you pay for each person who has a login", ...EVERY_PLAN],
    heroTitle: "Bring the whole team.",
    heroCopy: "Everything in Free, with as many people as you need: planners, foremen and the crews in the field.",
    blurb: "Everything in Free, with no limit on how many people you add.",
    badge: "For growing teams",
    finalCta: "One schedule for everybody on the job.",
    upgradeCopy: `Pro is ${usd("pro")} per person a month. TimeCard, for crew hours, is ${formatPlanUsd(TIMECARD_PRICE)} more. Business has both, for ${usd("business")}.`
  },
  {
    id: "business",
    name: "Business",
    detail: "With TimeCard included",
    price: formatPlanUsd(PLAN_PRICES.business ?? 0),
    priceMonthly: PLAN_PRICES.business,
    priceNote: "Per user / month",
    cta: MAIN_CTA.label,
    icon: BriefcaseBusiness,
    tone: "orange",
    features: [
      "TimeCard included: everyone puts in their own hours, and an Owner or Admin approves the week",
      "As many people as you need: you pay for each person who has a login",
      ...EVERY_PLAN
    ],
    heroTitle: "The schedule and the hours.",
    heroCopy: "Everything in Pro, with TimeCard included, so the hours people worked sit beside the plan they worked to.",
    blurb: "Everything in Pro, plus TimeCard for the hours your people work.",
    badge: "TimeCard included",
    finalCta: "Plan the week, and approve the hours in the same place.",
    upgradeCopy: "Need a price for a large team? Enterprise is agreed with you."
  },
  {
    id: "enterprise",
    name: "Enterprise",
    detail: "A price agreed with you",
    price: "Custom",
    priceMonthly: PLAN_PRICES.enterprise,
    priceNote: "Per user / month",
    cta: "Contact sales",
    icon: Building2,
    tone: "violet",
    features: [
      "A price agreed with you: for as many people as you have",
      "TimeCard included: everyone puts in their own hours, and an Owner or Admin approves the week",
      ...EVERY_PLAN
    ],
    heroTitle: "For a large team.",
    heroCopy: "The same BuildFlow, with everything in Business, and a price and a number of people we agree with you.",
    blurb: "Everything in Business, with the price and the number of people agreed with you.",
    badge: "For large teams",
    finalCta: "Tell us how many of you there are.",
    upgradeCopy: "Say how many people plan and run the work, and we'll come back to you with a price."
  }
];

export const planById = Object.fromEntries(productPlans.map((plan) => [plan.id, plan])) as Record<ProductPlanId, ProductPlan>;

type Faq = { q: string; a: string };

const YEARLY = `Yes. Paying for the year saves ${Math.round(YEARLY_DISCOUNT * 100)} percent: Pro comes to ${usd("pro", "yearly")} and Business to ${usd("business", "yearly")} per person a month.`;
const MOVE = "Yes, up or down. Your schedule, crews and materials stay where they are.";
const DATA = "Yes. Every schedule page, and every list of projects, crews, inventory, field updates and delays, has a CSV export.";

/** The questions above the footer of each plan's own page. */
export const PLAN_FAQS: Record<ProductPlanId, Faq[]> = {
  free: [
    { q: "Is the Free plan really free?", a: "Yes. It costs $0 and doesn't ask for a card." },
    {
      q: "How many people can use it?",
      a: `Up to ${FREE_PLAN_SEATS}, each with their own login. Pro and Business take as many as you need.`
    },
    {
      q: "What is in it?",
      a: "The whole schedule, field updates with photos, weather, early warnings, materials, equipment and reports. There is no limit on jobs or projects."
    },
    {
      q: `What are the first ${FREE_DAYS} days?`,
      a: `Every new workspace starts with ${FREE_DAYS} days of everything, TimeCard too. After that you stay on Free or pick a paid plan.`
    },
    { q: "Can we move to a paid plan later?", a: MOVE },
    { q: "Can we get our data out?", a: DATA }
  ],
  pro: [
    { q: "What does Pro cost?", a: `${usd("pro")} per person a month. You pay for each person who has a login.` },
    { q: "Is there a discount for paying yearly?", a: YEARLY },
    {
      q: "What does Pro add over Free?",
      a: `People. Free is for up to ${FREE_PLAN_SEATS}, Pro is for as many as you need. The program is the same.`
    },
    {
      q: "Is TimeCard part of Pro?",
      a: `It is an extra, at ${formatPlanUsd(TIMECARD_PRICE)} per person a month. It comes with Business and Enterprise.`
    },
    { q: "Can we change plans later?", a: MOVE },
    { q: "Can we get our data out?", a: DATA }
  ],
  business: [
    { q: "What does Business cost?", a: `${usd("business")} per person a month. You pay for each person who has a login.` },
    { q: "Is there a discount for paying yearly?", a: YEARLY },
    {
      q: "What does Business add over Pro?",
      a: `TimeCard. Everyone puts in their own hours, and an Owner or Admin approves the week.${BUSINESS_SAVES_TEXT}`
    },
    {
      q: "Can we have TimeCard without Business?",
      a: `Yes. On Free and Pro it is an extra, at ${formatPlanUsd(TIMECARD_PRICE)} per person a month.`
    },
    { q: "Can we change plans later?", a: MOVE },
    { q: "Can we get our data out?", a: DATA }
  ],
  enterprise: [
    { q: "How is Enterprise priced?", a: "With you, by how many people you have. There is no list price." },
    {
      q: "What does Enterprise add over Business?",
      a: "Nothing in the program itself: it is the same BuildFlow, with TimeCard included. The price and the number of people are agreed with you."
    },
    { q: "How do we start?", a: "Write to us on the Contact sales page, with how many people plan and run the work." },
    { q: "Can we look at it first?", a: "Yes. The demo is a whole workspace with made-up jobs that you can click through." },
    { q: "Can we get our data out?", a: DATA }
  ]
};

/** The questions of the plans overview. */
export const PLANS_FAQS: Faq[] = [
  {
    q: "What do the plans cost?",
    a: `Free is $0, Pro is ${usd("pro")} and Business is ${usd("business")} per person a month. Enterprise is priced with you.`
  },
  { q: "Is there a discount for paying yearly?", a: YEARLY },
  {
    q: "What is the difference between them?",
    a: `How many people they are for, and TimeCard. Free is for up to ${FREE_PLAN_SEATS} people, the others for as many as you need, and TimeCard comes with Business and Enterprise. The rest of the program is the same.`
  },
  {
    q: "Does anything cost extra?",
    a: `Only TimeCard, on Free and Pro: ${formatPlanUsd(TIMECARD_PRICE)} per person a month.`
  },
  { q: "Can we move between plans later?", a: MOVE },
  {
    q: "Can we bring a schedule we already have?",
    a: "Yes, from a Primavera P6 or Microsoft Project file. You see what BuildFlow found before anything is added."
  }
];

/** The comparison: what is the same in every plan, and the little that isn't. In the order of `productPlans`. */
export const PLAN_COMPARISON: Array<{ group: string; rows: Array<{ label: string; values: Array<boolean | string> }> }> = [
  {
    group: "People and hours",
    rows: [
      { label: "People", values: [`Up to ${FREE_PLAN_SEATS}`, "As many as you need", "As many as you need", "Agreed with you"] },
      { label: "Owner, Admin and Member roles", values: [true, true, true, true] },
      {
        label: "TimeCard",
        values: [`${formatPlanUsd(TIMECARD_PRICE)} per person`, `${formatPlanUsd(TIMECARD_PRICE)} per person`, true, true]
      }
    ]
  },
  {
    group: "The schedule",
    rows: [
      { label: "Schedule, Month, Kanban and Gantt", values: [true, true, true, true] },
      { label: "As many jobs and projects as you like", values: [true, true, true, true] },
      { label: "Conflict warnings", values: [true, true, true, true] },
      { label: "Weather and early warnings", values: [true, true, true, true] },
      { label: "Primavera P6 and Microsoft Project import", values: [true, true, true, true] },
      { label: "Crew calendar links", values: [true, true, true, true] }
    ]
  },
  {
    group: "Field and office",
    rows: [
      { label: "Field updates with photos", values: [true, true, true, true] },
      { label: "Materials and equipment", values: [true, true, true, true] },
      { label: "Reports", values: [true, true, true, true] },
      { label: "CSV exports", values: [true, true, true, true] }
    ]
  }
];

/** Which plan is right: one line for each. */
export const PLAN_PICKS: Record<ProductPlanId, { pick: string; text: string; unlock: string }> = {
  free: {
    pick: `If there are ${FREE_PLAN_SEATS} of you or fewer`,
    text: "Run the whole schedule, with field updates, weather and reports.",
    unlock: "Costs nothing."
  },
  pro: {
    pick: "If there are more of you",
    text: "The same program, with a login for everybody who plans or runs the work.",
    unlock: "Adds people."
  },
  business: {
    pick: "If you want the hours too",
    text: "Everyone puts in their own time, and an Owner or Admin approves it.",
    unlock: "Adds TimeCard."
  },
  enterprise: {
    pick: "If you are a large team",
    text: "Everything in Business, at a price we agree with you.",
    unlock: "Adds a price of your own."
  }
};
