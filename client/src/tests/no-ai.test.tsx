/**
 * The AI is out of the program (2026-12-28; commit 09c9827 is the last one that has it, and it is
 * meant to come back later). What this holds is that nothing is left behind: no call to a server
 * route that is gone, no button for it, and nothing else that used to go through the assistant
 * left without a job — "Check Weather" asked the assistant, and now brings the weather panel up.
 *
 * DelayIQs and WeatherIQ are not AI: they are the program's own rules, and they stay.
 */
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import App from "../App";
import { enterDashboard, installAppHarness, state } from "../test/appHarness";
import { lookOn } from "../look/switch";

const SRC = join(dirname(fileURLToPath(import.meta.url)), "..");

/** What a file says with its comments taken out: the comments may tell the history. */
const wording = (name: string) =>
  readFileSync(join(SRC, name), "utf8")
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/(^|\s)\/\/.*$/gm, "");

describe("the front page without the AI", () => {
  it("promises it nowhere: not in the words of any public page, nor on any page App.tsx draws", () => {
    const landing = readdirSync(join(SRC, "landing"), { recursive: true }).filter(
      (name) => /\.tsx?$/.test(name) && !name.includes(".test.")
    );
    expect(landing.length).toBeGreaterThan(8);
    for (const name of [...landing.map((file) => `landing/${file}`), "App.tsx"]) {
      // (the retired addresses stay in the router, so an old link still lands)
      const said = wording(name)
        .split("\n")
        .filter((line) => /\bAI\b|\bassistants?\b/i.test(line) && !/^\s*"#[\w-]+": "\w+",?$/.test(line));
      expect(said, name).toEqual([]);
    }
  });
});

describe("the program without the AI", () => {
  installAppHarness();

  it("asks the server for nothing under /api/ai", () => {
    const files = (readdirSync(SRC, { recursive: true }) as string[]).filter((name) => /\.tsx?$/.test(name) && !name.includes(".test."));
    expect(files.length).toBeGreaterThan(50);
    expect(files.filter((name) => readFileSync(join(SRC, name), "utf8").includes("/api/ai"))).toEqual([]);
  });

  it("offers it nowhere on the Dashboard, the top bar or the rail", async () => {
    render(<App />);
    await enterDashboard();
    expect(screen.queryAllByRole("button", { name: /\bAI\b|assistant/i })).toEqual([]);
    expect(document.body.textContent).not.toMatch(/\bAI\b/);
  });

  // today's look; the new look's side of this is in look-home.test.tsx
  it.skipIf(lookOn())("brings the weather panel up from Check Weather", async () => {
    render(<App />);
    await enterDashboard();
    fireEvent.click(await screen.findByRole("button", { name: "Check Weather" }));
    await waitFor(() => expect(document.querySelector('[data-dash-drag-id="weather"]')?.className).toContain("is-bf-focused"));
  });

  it("opens a workspace that still names the AI add-on", async () => {
    // the server drops an add-on that is no longer offered; this is a payload that still carries it
    state.bootstrapPayload = { ...state.bootstrapPayload, selectedProducts: ["schedule-ai", "time-cards"] as never };
    render(<App />);
    await enterDashboard();
    await waitFor(() => expect(JSON.parse(window.localStorage.getItem("buildflow.selectedProducts") ?? "null")).toEqual(["time-cards"]));
  });
});
