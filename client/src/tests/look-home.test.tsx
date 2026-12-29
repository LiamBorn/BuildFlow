/**
 * Home in the new look: the hat, the greeting, the one big box and the shortcuts under it hold what today's banner holds.
 * These are the new look's side of the cases marked "today's look" in App, no-ai, labeled-sidebar and the dashboard tests.
 */
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { enterDashboard, installAppHarness } from "../test/appHarness";

vi.hoisted(() => window.localStorage.setItem("buildflow.look", "recastable"));
import App from "../App";

describe("Home in the new look", () => {
  installAppHarness();
  beforeEach(async () => {
    window.localStorage.setItem("buildflow.look", "recastable");
    render(<App />);
    await enterDashboard();
    // "What's new" opens once for somebody new, a moment after Home, and takes the first Escape once it is listening
    const news = () => document.querySelector(".hs-upd-dialog");
    await waitFor(() => expect(news()).not.toBeNull());
    await waitFor(() => {
      if (news()) fireEvent.keyDown(document.body, { key: "Escape" });
      expect(news()).toBeNull();
    });
  });
  const hero = () => document.querySelector<HTMLElement>(".rc-hero")!;

  it("reads greeting, lede, search, plan line, then the buttons, in the document as on screen", () => {
    const order = [...hero().querySelectorAll(".hs-home-greeting, .hs-home-sub, .rc-hero-bar, .rc-hero-meta, .rc-chips")].map(
      (el) => el.classList[0]
    );
    expect(order).toEqual(["rc-hero-title", "rc-hero-sub", "rc-hero-bar", "rc-hero-meta", "rc-chips"]);
    expect(within(hero()).getByText("Your hub for construction scheduling, insights, and execution.")).toBeInTheDocument();
    expect(hero().querySelector(".rc-hero-quote")?.textContent).toMatch(/Plan the work, then work the plan\./);
  });

  it("says the greeting once to a screen reader, and rises it a word at a time for everybody else", () => {
    const title = within(hero()).getByRole("heading", { level: 1, name: /^Good (morning|afternoon|evening), \w+$/ });
    const words = [...title.querySelectorAll(".rc-hero-word")];
    expect(words.map((word) => word.textContent).join(" ")).toBe(title.getAttribute("aria-label"));
    expect(words.every((word) => word.getAttribute("aria-hidden") === "true")).toBe(true);
    // everything up to the comma wears the sky
    expect(words.filter((word) => word.classList.contains("is-sky")).map((word) => word.textContent)).toEqual([
      "Good",
      expect.stringMatching(/,$/)
    ]);
  });

  it("opens the Schedule from its main button", async () => {
    fireEvent.click(within(hero()).getByRole("button", { name: /Open the Schedule/ }));
    expect(await screen.findByRole("heading", { name: /The whole plan/ })).toBeInTheDocument();
  });

  it("opens the search from the big box and from its arrow", async () => {
    for (const name of [/Search BuildFlow/, /^Search$/]) {
      fireEvent.click(within(hero()).getByRole("button", { name }));
      const field = await screen.findByRole("combobox", { name: "Search pages and views" });
      fireEvent.keyDown(field, { key: "Escape" });
      await waitFor(() => expect(document.querySelector(".cmdk-input")).toBeNull());
    }
  });

  it("keeps the four quick actions as numbered shortcuts, and they do what the panel's do", async () => {
    const chips = [...hero().querySelectorAll<HTMLElement>(".rc-chip:not(.is-main)")];
    expect(chips.map((chip) => chip.textContent)).toEqual(["1Update Progress", "2Look Ahead", "3Rebalance Crew", "4Check Weather"]);
    fireEvent.click(chips[3]);
    await waitFor(() => expect(document.querySelector('[data-dash-drag-id="weather"]')?.className).toContain("is-bf-focused"));
  });

  it("carries the date, the workspace switcher and the layout controls", async () => {
    expect(await screen.findAllByRole("button", { name: "Workspace: Asphalt" })).toHaveLength(1);
    expect(document.querySelector(".hs-home-date")?.textContent).toMatch(/2026/);
    const controls = within(hero())
      .getByRole("button", { name: /Reset layout/ })
      .closest(".hs-home-topline-actions") as HTMLElement;
    expect(
      within(controls)
        .getAllByRole("button")
        .map((button) => button.getAttribute("aria-label") ?? button.textContent?.trim())
    ).toEqual(["Reset layout", "Add a section", "Customize"]);
  });
});
