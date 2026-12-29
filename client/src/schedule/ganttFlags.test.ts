/** The Gantt's flags: a few days apart they were drawn over each other, so each takes the first line where it is clear. */
import { describe, expect, it } from "vitest";
import { layoutFlags } from "../components/ui/gantt";

describe("the Gantt's flags", () => {
  it("keeps flags that would touch on lines of their own, and reuses the first line once there is room", () => {
    const { lane, count } = layoutFlags([
      { id: "today", label: "Today", x: 300 },
      { id: "christmas", label: "Christmas Day", x: 285 },
      { id: "new-year", label: "New Year's Day", x: 330 },
      { id: "far", label: "Riverside Office Building target", x: 900 }
    ]);
    expect(lane).toEqual({ today: 0, christmas: 1, "new-year": 2, far: 0 });
    expect(count).toBe(3);
  });

  it("stops at four lines, so a crowd of flags cannot push the chart off the screen", () => {
    const crowd = Array.from({ length: 9 }, (_, index) => ({ id: `f${index}`, label: "Project target", x: 300 }));
    expect(layoutFlags(crowd).count).toBe(4);
  });

  it("asks for no line when there are no flags", () => {
    expect(layoutFlags([])).toEqual({ lane: {}, count: 0 });
  });
});
