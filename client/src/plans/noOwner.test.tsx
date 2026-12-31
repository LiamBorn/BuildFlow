/* A workspace where nobody has the Owner's role, as in the demo: the pages said "Only the Owner, the Owner, can pick a plan".
   With an Owner the sentences are tested in plans.test.tsx. */
import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import type { PlanStanding } from "@buildflow/shared";
import App from "../App";
import { enterDashboard, installAppHarness, state } from "../test/appHarness";
import { bootstrapFixture } from "../test/fixture";
import { locked, onFree } from "../test/standing";

const MEMBER = { ...bootstrapFixture.users[0], id: "u-member", name: "Sam Rivera", permission: "member", avatar: "SR" } as const;
const start = async (standing: PlanStanding) => {
  state.bootstrapPayload = { ...bootstrapFixture, users: [MEMBER], activeUser: MEMBER, standing };
  render(<App />);
  await enterDashboard();
};

installAppHarness();
beforeEach(() => window.sessionStorage.clear());

describe("without anybody who is the Owner", () => {
  it("says it once on the Billing page", async () => {
    await start(onFree());
    fireEvent.click(document.querySelector<HTMLElement>('.hs-rail-btn[aria-label="Settings"]')!);
    fireEvent.click(within(await screen.findByLabelText("Settings categories")).getByRole("button", { name: "Billing" }));
    expect(document.querySelector(".bfplan")).toHaveTextContent("Only the Owner can pick a plan and see the bills.");
  });

  it("says it once in the window of day 15", async () => {
    await start(locked());
    const dialog = await screen.findByRole("dialog", { name: "Your 14 days are over" });
    expect(dialog).toHaveTextContent("It can be changed again once the Owner has picked a plan.");
  });
});
