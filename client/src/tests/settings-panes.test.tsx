/**
 * Settings has only what works. Until 2026-12-31 it had 34 switches, lists and buttons that did nothing, one of them a two-factor
 * switch that stood on. A feature adds its page in settings/panes.tsx.
 */
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { Bell } from "lucide-react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type * as Panes from "../settings/panes";
import type { SettingsPane } from "../settings/panes";
import { enterDashboard, installAppHarness } from "../test/appHarness";

const extra = vi.hoisted(() => ({ panes: [] as unknown[] }));
vi.mock("../settings/panes", async (original) => {
  const real = await original<typeof Panes>();
  return {
    ...real,
    get SETTINGS_PANES() {
      return [...real.SETTINGS_PANES, ...extra.panes];
    }
  };
});
import App from "../App";
import { SETTINGS_PANES } from "../settings/panes";

async function openSettings() {
  render(<App />);
  await enterDashboard();
  fireEvent.click(document.querySelector<HTMLButtonElement>('.hs-rail-btn[aria-label="Settings"]')!);
  return waitFor(() => {
    const page = document.querySelector<HTMLElement>(".settings-page");
    if (!page) throw new Error("Settings is not open");
    return page;
  });
}

describe("Settings", () => {
  installAppHarness();
  afterEach(() => {
    extra.panes = [];
  });

  it("no longer shows the settings that did nothing", async () => {
    const page = await openSettings();
    const rail = page.querySelector<HTMLElement>(".settings-rail")!;
    for (const button of within(rail).getAllByRole("button")) {
      fireEvent.click(button);
      expect(page.querySelector(".settings-toggle"), `${button.textContent} has a switch`).toBeNull();
      // these two were drawn by helpers that gave them no action at all
      expect(page.querySelector(".settings-row > select, .settings-row > .settings-action-button")).toBeNull();
    }
    expect(screen.queryByText("Session timeout")).toBeNull();
    if (!SETTINGS_PANES.some((pane) => pane.id === "security")) expect(screen.queryByText("Two-factor authentication")).toBeNull();
  });

  it("shows a feature's page under its group, only to those who may see it, and lets it go to another page", async () => {
    const pane = (over: Partial<SettingsPane>): SettingsPane => ({
      id: "try-out",
      group: "Features",
      label: "Try-out",
      icon: Bell,
      title: "A try-out",
      description: "Only in this test.",
      Panel: ({ data, openView }) => (
        <button type="button" onClick={() => openView("general")}>
          {data.projects.length} projects
        </button>
      ),
      ...over
    });
    extra.panes = [pane({}), pane({ id: "hidden", label: "Hidden", show: () => false })];
    const page = await openSettings();
    const rail = within(page.querySelector<HTMLElement>(".settings-rail")!);
    expect(rail.getByRole("heading", { name: "Features" })).toBeInTheDocument();
    expect(rail.queryByRole("button", { name: "Hidden" })).toBeNull();
    fireEvent.click(rail.getByRole("button", { name: "Try-out" }));
    expect(screen.getByRole("heading", { level: 1, name: "A try-out" })).toBeInTheDocument();
    expect(screen.getByText("Feature settings")).toBeInTheDocument();
    fireEvent.click(within(page).getByRole("button", { name: /\d+ projects/ }));
    expect(screen.getByRole("heading", { level: 1, name: "General" })).toBeInTheDocument();
  });

  it("has an id of its own for every page", () => {
    const ids = [
      "profile",
      "preferences",
      "devices",
      "general",
      "workCalendar",
      "people",
      "billing",
      ...SETTINGS_PANES.map(({ id }) => id)
    ];
    expect(new Set(ids).size).toBe(ids.length);
  });
});
