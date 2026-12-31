import { describe, expect, it } from "vitest";
import { ADD_ONS, FREE_DAYS, PLANS, YEARLY_SAVING, daysUntil, dollars, pricePerPerson, priceTotal } from "./plans";

describe("the table of plans", () => {
  it("holds the prices the pages name", () => {
    expect([PLANS.free.monthly, PLANS.pro.monthly, PLANS.business.monthly, PLANS.enterprise.monthly]).toEqual([0, 20, 25, null]);
    expect(ADD_ONS["time-cards"].monthly).toBe(8);
    expect(PLANS.free.people).toBe(5);
    expect(FREE_DAYS).toBe(14);
  });

  // It once cost $20 more than the two things it is made of.
  it("sells Business for no more than Pro and TimeCard bought apart", () => {
    expect(PLANS.business.monthly!).toBeLessThanOrEqual(PLANS.pro.monthly! + ADD_ONS["time-cards"].monthly);
  });

  it("takes a fifth off by the year, for every person and all twelve months", () => {
    expect(YEARLY_SAVING).toBeCloseTo(0.2);
    expect(pricePerPerson("pro", "yearly")).toBeCloseTo(16);
    expect(pricePerPerson("business", "yearly")).toBeCloseTo(20);
    expect(priceTotal("pro", "monthly", 6)).toBeCloseTo(120);
    expect(priceTotal("pro", "yearly", 6)).toBeCloseTo(1152);
    expect(priceTotal("enterprise", "monthly", 6)).toBeNull();
    expect([dollars(20), dollars(6.4), dollars(1152)]).toEqual(["$20", "$6.40", "$1,152"]);
  });

  it("counts a day that has begun, and never below nothing", () => {
    const now = Date.parse("2026-06-16T12:00:00.000Z");
    expect(daysUntil("2026-06-30T12:00:00.000Z", now)).toBe(14);
    expect(daysUntil("2026-06-16T12:00:01.000Z", now)).toBe(1);
    expect(daysUntil("2026-06-01T00:00:00.000Z", now)).toBe(0);
    expect(daysUntil(null, now)).toBe(0);
  });
});
