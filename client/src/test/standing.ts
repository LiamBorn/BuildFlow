import type { PlanStanding } from "@buildflow/shared";

/** Where a workspace stands, as the server says it: in the middle of its free days, unless a test says otherwise. The clock is 2026-06-16. */
export const standing = (is: Partial<PlanStanding> = {}): PlanStanding => ({
  state: "trial",
  locked: false,
  plan: null,
  wish: null,
  freeUntil: "2026-06-25T09:00:00.000Z",
  daysLeft: 9,
  people: { used: 2, invited: 0, limit: null, room: null, full: false, why: null },
  addOns: ["time-cards"],
  bought: null,
  boughtAddOns: {},
  ended: null,
  sells: { pro: true, business: true, "time-cards": true },
  test: false,
  ...is
});

const over = { freeUntil: null, daysLeft: 0, addOns: [] };
/** Day 15, with nothing picked. */
export const locked = (is: Partial<PlanStanding> = {}) =>
  standing({
    ...over,
    state: "choose",
    locked: true,
    people: {
      used: 2,
      invited: 0,
      limit: null,
      room: 0,
      full: true,
      why: "The free days are over. Once a plan is picked, people can be invited again."
    },
    ...is
  });
export const onFree = (is: Partial<PlanStanding> = {}) =>
  standing({ ...over, state: "free", plan: "free", people: { used: 2, invited: 0, limit: 5, room: 3, full: false, why: null }, ...is });
/** Pro for six people, paid by the month. */
export const onPro = (is: Partial<PlanStanding> = {}) =>
  standing({
    ...over,
    state: "paid",
    plan: "pro",
    people: { used: 2, invited: 0, limit: 6, room: 4, full: false, why: null },
    bought: { period: "monthly", people: 6, failed: false, renewsAt: "2026-07-16T09:00:00.000Z", endsAt: null },
    ...is
  });
