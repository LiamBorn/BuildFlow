/**
 * Settings is a window in the new look and a page in today's. It is the same Settings: every section, and in every section
 * every button, switch, list and field the page has, is in the window too.
 */
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type * as Switch from "../look/switch";
import { enterDashboard, installAppHarness } from "../test/appHarness";

const look = vi.hoisted(() => ({ on: false }));
vi.mock("../look/switch", async (original) => ({ ...(await original<typeof Switch>()), lookOn: () => look.on }));
import App from "../App";

const nameOf = (el: Element) => {
  const labels = (el as HTMLInputElement).labels;
  return (el.getAttribute("aria-label") ?? labels?.[0]?.textContent ?? el.textContent ?? "").replace(/\s+/g, " ").trim();
};

/** Section by section: what can be pressed, picked or filled in. */
async function everySetting(on: boolean) {
  look.on = on;
  render(<App />);
  await enterDashboard();
  fireEvent.click(document.querySelector<HTMLButtonElement>('.hs-rail-btn[aria-label="Settings"]')!);
  if (on) expect(await screen.findByRole("dialog", { name: "Settings" })).toBeInTheDocument();
  const root = await waitFor(() => {
    const page = document.querySelector<HTMLElement>(".settings-page");
    if (!page) throw new Error("Settings is not open");
    return page;
  });
  const nav = root.querySelector<HTMLElement>(".settings-rail")!;
  const found: Record<string, string[]> = {};
  for (const name of within(nav)
    .getAllByRole("button")
    .map((tab) => nameOf(tab))) {
    fireEvent.click(within(nav).getByRole("button", { name }));
    found[name] = [...root.querySelectorAll("button, input, select, textarea, a[href]")]
      .filter((el) => !nav.contains(el))
      .map((el) => `${el.tagName.toLowerCase()} ${nameOf(el)}`)
      .sort();
  }
  cleanup();
  return found;
}

describe("Settings in the new look", () => {
  installAppHarness();

  it("has every section and every setting the page has", async () => {
    const page = await everySetting(false);
    const box = await everySetting(true);
    expect(Object.keys(page).length).toBeGreaterThan(12);
    expect(Object.keys(box)).toEqual(Object.keys(page));
    for (const section of Object.keys(page)) {
      const left = [...box[section]];
      const missing = page[section].filter((item) => {
        const at = left.indexOf(item);
        if (at >= 0) left.splice(at, 1);
        return at < 0;
      });
      expect(missing, `missing from ${section}`).toEqual([]);
    }
  });

  it("brings the colors, fonts, Light and Dark, and the layout into Preferences", async () => {
    const { Preferences } = await everySetting(true);
    for (const item of [
      "select Colors",
      "select Fonts",
      "button Light",
      "button Dark",
      "button System",
      "button Centered",
      "button Full Width",
      "button Sidebar",
      "button Labeled"
    ])
      expect(Preferences).toContain(item);
  });
});
