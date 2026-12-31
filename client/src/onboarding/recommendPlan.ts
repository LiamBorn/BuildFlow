/**
 * Which plan to put in front of a new workspace, from two answers: roughly what the
 * business bills a month, and how many people are in it (onboarding step 4, 2026-09-22).
 *
 * This is a RULE, written out, not a model: it can be read, tested and explained on the card
 * in one sentence, which is what the `reason` is for. The person is shown WHY, not asked to
 * trust a verdict.
 *
 * Since 2026-12-31 it goes by the number of people first, because that is what the plans really
 * differ in: Free stops at five, Pro doesn't, Business has TimeCard in it, Enterprise is agreed
 * on. What a business bills only helps to guess the number of people when that was skipped. (It
 * used to send small, well paid crews to Pro for a limit on the schedule that Free doesn't have.)
 *
 * Both answers are optional (the step has Skip, and revenue has "Prefer not to say"). With
 * neither, the recommendation is Pro: it has no limit on people, so it fits whoever comes.
 */
import type { PlanId } from "@buildflow/shared";
import { FREE_PLAN_SEATS } from "../landing/plans";

export const REVENUE_OPTIONS = [
  { id: "starting", label: "Just starting out" },
  { id: "under25k", label: "Under $25k / month" },
  { id: "25k-100k", label: "$25k – $100k / month" },
  { id: "100k-500k", label: "$100k – $500k / month" },
  { id: "500k-2m", label: "$500k – $2M / month" },
  { id: "2m+", label: "$2M+ / month" },
  { id: "private", label: "Prefer not to say" }
] as const;
export type RevenueBand = (typeof REVENUE_OPTIONS)[number]["id"];

/**
 * `seats` is what the band becomes on the plan — every plan is priced per seat, and
 * onboarding has always recorded a seat count on the org. A band's seats are a number inside
 * the band, not its upper edge: a 16–50 person business does not buy fifty logins on day one.
 */
export const TEAM_OPTIONS = [
  { id: "solo", label: "Just me", seats: 1 },
  { id: "2-5", label: "2 – 5", seats: 5 },
  { id: "6-15", label: "6 – 15", seats: 10 },
  { id: "16-50", label: "16 – 50", seats: 25 },
  { id: "51-200", label: "51 – 200", seats: 75 },
  { id: "200+", label: "200+", seats: 200 }
] as const;
export type TeamBand = (typeof TEAM_OPTIONS)[number]["id"];

/** The seat count recorded when the team size was skipped — the same default the old plan step used. */
export const DEFAULT_SEATS = 5;
/** Free's cap, the number every public page shows (landing/plans.ts). */
export { FREE_PLAN_SEATS };

export type Recommendation = {
  plan: PlanId;
  seats: number;
  /** One sentence for the card: why this plan, in terms of what was answered. */
  reason: string;
};

export const revenueLabel = (band: RevenueBand | null) => REVENUE_OPTIONS.find((option) => option.id === band)?.label ?? null;
export const teamLabel = (band: TeamBand | null) => TEAM_OPTIONS.find((option) => option.id === band)?.label ?? null;
export const teamSeats = (band: TeamBand | null) => TEAM_OPTIONS.find((option) => option.id === band)?.seats ?? DEFAULT_SEATS;

export function recommendPlan(revenue: RevenueBand | null, team: TeamBand | null): Recommendation {
  const seats = teamSeats(team);
  const people = teamLabel(team);
  const money = revenueLabel(revenue);

  const few = team === "solo" || team === "2-5";

  // Five or fewer people: Free holds them, whatever they bill.
  if (few || (team === null && (revenue === "starting" || revenue === "under25k"))) {
    const who = team === "solo" ? "On your own" : people ? `With ${people} people` : "Starting out";
    return {
      plan: "free",
      seats,
      reason: `${who}, Free is enough: the whole schedule, for up to ${FREE_PLAN_SEATS} people. Move up when there are more of you.`
    };
  }
  // So many people that the price is agreed on, not picked.
  if (team === "200+" || (team === null && revenue === "2m+")) {
    return {
      plan: "enterprise",
      seats,
      reason: `${team === "200+" ? "With 200 people or more" : `At ${money?.replace(" / month", " a month")}`}, talk to us: on Enterprise we agree on the price and the number of people with you.`
    };
  }
  // Many people's hours to keep track of: TimeCard is part of Business.
  if (team === "51-200" || (team === null && revenue === "500k-2m")) {
    return {
      plan: "business",
      seats,
      reason: `${team === "51-200" ? "With 51 to 200 people" : "At $500k to $2M a month"}, there are many hours to keep track of. Business has TimeCard in it, for everybody's hours and their approval.`
    };
  }
  if (team !== null) {
    return {
      plan: "pro",
      seats,
      reason: `A crew of ${people} is past Free's ${FREE_PLAN_SEATS} people. Pro has no limit on people.`
    };
  }
  return {
    plan: "pro",
    seats,
    reason:
      revenue === null || revenue === "private"
        ? `Pro has no limit on people. If there are ${FREE_PLAN_SEATS} of you or fewer, Free is enough.`
        : `At ${money?.replace(" / month", " a month")}, there are probably more than ${FREE_PLAN_SEATS} of you. Pro has no limit on people.`
  };
}
