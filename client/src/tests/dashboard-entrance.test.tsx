/**
 * The Dashboard's entrance — the reference's cascade on the click that opens the page.
 * The sheet staggers every panel by `--bfe-i`, its place in the reading order, which the
 * board writes as an inline variable; and clicking Home in the rail while the Dashboard is
 * already showing remounts it, so the entrance plays again.
 */
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeAll, describe, expect, it } from "vitest";
import App from "../App";
import { bootstrapFixture } from "../test/fixture";
import { enterDashboard, installAppHarness, state } from "../test/appHarness";
import { BOARD_RANK_CAP, __resetOpeningGate } from "../motion";
import { lookOn } from "../look/switch";

/**
 * Load TimeCard.tsx before any case needs it, because two lazy components share it.
 *
 * Since 06a51d4 both the TimeCard PAGE and the Dashboard's TimeCard CARDS are React.lazy over the
 * same module, so `enterDashboard()` starts that import in every case here. The TimeCard case then
 * clicks through to the page and wins or loses a race with a load it did not start.
 *
 * Measured, rather than guessed at: opening the page cold — module not yet loaded — takes 2,119ms
 * idle and 1,866ms under load. Warm, once the module is in, the same open takes 442ms. Testing
 * Library's async default is 1000ms. So a cold open never fits and a warm one always does, and
 * which of the two the case gets depends on whether the Dashboard's copy of that import happened
 * to finish first. That is the flake: it failed three times across two sessions, each time reading
 * "Unable to find role=heading TimeCard", which looks like a broken page rather than a module still
 * arriving.
 *
 * Importing it here settles it before any case runs. Deterministic, rather than a timeout raised
 * until the machine usually wins.
 */
beforeAll(async () => {
  await import("../TimeCard");
});

/**
 * The element at `selector`, once it is a DIFFERENT one from `before`.
 *
 * Every case below clicks a rail control and checks the page remounted, which is how the entrance
 * replays. They each used to read the DOM on the line after the click, which assumes React has
 * committed by then. It usually has; under load it sometimes has not, and the read then sees either
 * the old element or nothing, so the case failed for a reason that had nothing to do with the
 * entrance. It cost three separate diagnoses across two sessions before being called a flake.
 *
 * The TimeCard case was the one that actually failed, because it is the only page mounted inside a
 * Suspense boundary — TimeCard.tsx is loaded on demand since 06a51d4 so the marketing pages stop
 * shipping it — which gives React one more reason to defer the commit. The other eleven carried the
 * same race latently; the Crews case had already failed once earlier the same day.
 *
 * Waiting does not weaken anything. The assertion is still "present AND not the same element"; if
 * the entrance genuinely stops replaying, this retries and then fails, which is the right outcome
 * reached a second later.
 */
async function remounted(selector: string, before: Element | null) {
  await waitFor(() => {
    const now = document.querySelector(selector);
    expect(now, `${selector} is not on the page`).not.toBeNull();
    expect(now, `${selector} did not remount, so the entrance did not replay`).not.toBe(before);
  });
}

describe("the Dashboard's entrance", () => {
  installAppHarness();

  it("ranks every panel in reading order for the sheet's cascade", async () => {
    render(<App />);
    await enterDashboard();

    const panels = [...document.querySelectorAll<HTMLElement>(".dash-block")];
    expect(panels.length).toBe(13);
    const ranked = panels.map((panel) => ({
      rank: Number(panel.style.getPropertyValue("--bfe-i")),
      top: parseFloat(panel.style.top),
      left: parseFloat(panel.style.left)
    }));
    // every panel carries a rank, and the ranks are exactly 0..12
    expect(ranked.map((entry) => entry.rank).sort((a, b) => a - b)).toEqual([...Array(13).keys()]);
    // and the ranks follow the reading order: down the page, then across
    const inOrder = [...ranked].sort((a, b) => a.rank - b.rank);
    for (let i = 1; i < inOrder.length; i += 1) {
      const before = inOrder[i - 1];
      const after = inOrder[i];
      expect(
        after.top > before.top || (after.top === before.top && after.left >= before.left),
        `rank ${after.rank} after ${before.rank}`
      ).toBe(true);
    }
  });

  it("plays again when Home is clicked while the Dashboard is already showing", async () => {
    render(<App />);
    await enterDashboard();
    const before = document.querySelector(".dash-block");
    expect(before).not.toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Home" }));

    await remounted(".dash-block", before); // a fresh mount: the animations run from their first frame
    expect(await screen.findByRole("heading", { name: "Pending Approvals" })).toBeInTheDocument();
  });

  it("plays again on the Schedule page when Schedule is clicked while it is already showing", async () => {
    render(<App />);
    await enterDashboard();
    fireEvent.click(screen.getByRole("button", { name: "Schedule (New)" }));
    await screen.findByRole("heading", { name: /The whole plan/ });
    const before = document.querySelector(".sched-board-host");
    expect(before).not.toBeNull();
    // the board's sections are ranked for the cascade there too
    expect(document.querySelector<HTMLElement>(".sched-board-host .dash-block")?.style.getPropertyValue("--bfe-i")).not.toBe("");

    fireEvent.click(screen.getByRole("button", { name: "Schedule (New)" }));

    await remounted(".sched-board-host", before);
    expect(await screen.findByRole("heading", { name: /The whole plan/ })).toBeInTheDocument();
  });

  it("plays again on the Projects page when Operations is clicked while it is already showing", async () => {
    render(<App />);
    await enterDashboard();
    fireEvent.click(screen.getByRole("button", { name: "Operations" }));
    await screen.findByRole("heading", { name: "Projects" });
    const before = document.querySelector(".projects-page");
    expect(before).not.toBeNull();
    // the KPI strip's figures are the counting kind
    expect(document.querySelector(".projects-page .hs-kpi-value")?.textContent?.trim()).not.toBe("");

    fireEvent.click(screen.getByRole("button", { name: "Operations" }));

    await remounted(".projects-page", before);
    expect(await screen.findByRole("heading", { name: "Projects" })).toBeInTheDocument();
  });

  it("plays again on the Crews page when Crews is clicked in the flyout while it is already showing", async () => {
    render(<App />);
    await enterDashboard();
    const openCrews = async () => {
      const operations = screen.getByRole("button", { name: "Operations" });
      fireEvent.mouseEnter(operations.parentElement as HTMLElement);
      fireEvent.click(await screen.findByRole("menuitem", { name: /^Crews/ }));
      await screen.findByRole("heading", { name: "Crews" });
    };
    await openCrews();
    const before = document.querySelector(".crews-page");
    expect(before).not.toBeNull();
    expect(document.querySelector(".crews-page .hs-kpi-value")?.textContent?.trim()).not.toBe("");

    await openCrews();

    await remounted(".crews-page", before);
  });

  it("plays again on the Inventory page when the Resources rail button is clicked while it is already showing", async () => {
    render(<App />);
    await enterDashboard();
    fireEvent.click(screen.getByRole("button", { name: /^Resources( \(.*\))?$/ }));
    await screen.findByRole("heading", { name: /^Inventory/ });
    const before = document.querySelector(".inventory-page");
    expect(before).not.toBeNull();

    fireEvent.click(screen.getByRole("button", { name: /^Resources( \(.*\))?$/ }));

    await remounted(".inventory-page", before);
  });

  it("plays again on the DelayIQs page when its flyout entry is clicked while it is already showing", async () => {
    render(<App />);
    await enterDashboard();
    const field = screen.getByRole("button", { name: /^Field( \(.*\))?$/ });
    fireEvent.mouseEnter(field.parentElement as HTMLElement);
    fireEvent.click(screen.getByRole("menuitem", { name: /^DelayIQs/ }));
    await screen.findByRole("heading", { name: /^DelayIQs/ });
    const before = document.querySelector(".delayIQ-rx");
    expect(before).not.toBeNull();

    fireEvent.mouseEnter(field.parentElement as HTMLElement);
    fireEvent.click(screen.getByRole("menuitem", { name: /^DelayIQs/ }));

    await remounted(".delayIQ-rx", before);
  });

  it("plays again on the Reports page when the Reporting rail button is clicked while it is already showing", async () => {
    render(<App />);
    await enterDashboard();
    fireEvent.click(screen.getByRole("button", { name: /^Reporting( \(.*\))?$/ }));
    await screen.findByRole("heading", { name: /^Reports$/ });
    const before = document.querySelector(".reports-page");
    expect(before).not.toBeNull();

    fireEvent.click(screen.getByRole("button", { name: /^Reporting( \(.*\))?$/ }));

    await remounted(".reports-page", before);
  });

  it("plays again on the TimeCard page when its rail button is clicked while it is already showing", async () => {
    // an add-on page: without the product the rail opens the "Get Time Cards" prompt
    state.bootstrapPayload = { ...bootstrapFixture, selectedProducts: ["time-cards"] };
    render(<App />);
    await enterDashboard();
    fireEvent.click(within(screen.getByRole("navigation", { name: "Hubs" })).getByRole("button", { name: /^TimeCard( \(.*\))?$/ }));
    await screen.findByRole("heading", { name: /^TimeCard$/ });
    const before = document.querySelector(".tc-page");
    expect(before).not.toBeNull();

    fireEvent.click(within(screen.getByRole("navigation", { name: "Hubs" })).getByRole("button", { name: /^TimeCard( \(.*\))?$/ }));

    await remounted(".tc-page", before);
  });

  it("plays again on the Inventory page when its flyout entry is clicked while it is already showing", async () => {
    render(<App />);
    await enterDashboard();
    const resources = screen.getByRole("button", { name: /^Resources/ });
    fireEvent.mouseEnter(resources.parentElement as HTMLElement);
    fireEvent.click(screen.getByRole("menuitem", { name: /^Inventory/ }));
    await screen.findByRole("heading", { name: /^Inventory/ });
    const before = document.querySelector(".inventory-page");
    expect(before).not.toBeNull();

    fireEvent.mouseEnter(resources.parentElement as HTMLElement);
    fireEvent.click(screen.getByRole("menuitem", { name: /^Inventory/ }));

    await remounted(".inventory-page", before);
  });

  it("plays again on the Field Updates page when its flyout entry is clicked while it is already showing", async () => {
    render(<App />);
    await enterDashboard();
    const field = screen.getByRole("button", { name: /^Field( \(.*\))?$/ });
    fireEvent.mouseEnter(field.parentElement as HTMLElement);
    fireEvent.click(screen.getByRole("menuitem", { name: /^Field Updates/ }));
    await screen.findByRole("heading", { name: /^Field Updates/ });
    const before = document.querySelector(".field-updates-page");
    expect(before).not.toBeNull();

    fireEvent.mouseEnter(field.parentElement as HTMLElement);
    fireEvent.click(screen.getByRole("menuitem", { name: /^Field Updates/ }));

    await remounted(".field-updates-page", before);
  });

  // today's look; in the new one Settings is a window over the page, so it cannot be opened twice (look-frame.test.tsx)
  it.skipIf(lookOn())("plays again on the Settings page when it is opened from the account menu while it is already showing", async () => {
    render(<App />);
    await enterDashboard();
    const openSettings = () => {
      fireEvent.click(screen.getByRole("button", { name: / account$/ }));
      fireEvent.click(screen.getByRole("menuitem", { name: /^Settings$/ }));
    };
    openSettings();
    await screen.findByRole("heading", { name: /^Preferences$/ });
    const before = document.querySelector(".settings-rx");
    expect(before).not.toBeNull();

    openSettings();

    await remounted(".settings-rx", before);
  });

  // today's look; the new one has Updates there, which is a page to read (updates-page.test.tsx)
  it.skipIf(lookOn())("plays again on the Bookmarks page when its rail button is clicked while it is already showing", async () => {
    render(<App />);
    await enterDashboard();
    // the top bar's quick-access star is also named Bookmarks: take the rail's hub button
    const rail = () => within(screen.getByRole("navigation", { name: "Hubs" }));
    fireEvent.click(rail().getByRole("button", { name: /^Bookmarks( \(.*\))?$/ }));
    await screen.findByRole("heading", { name: /^Bookmarks$/ });
    const before = document.querySelector(".bookmarks-page");
    expect(before).not.toBeNull();

    fireEvent.click(rail().getByRole("button", { name: /^Bookmarks( \(.*\))?$/ }));

    await remounted(".bookmarks-page", before);
  });
});

/**
 * The opening, re-cut to docs/motion-spec.md (2026-09-19). The numbers are in
 * motion/tokens.ts and skin §74; what is wired in React is here — the board's place
 * in the cascade, the title's per-character reveal, and the once-a-session gate.
 */
describe("the Dashboard's opening", () => {
  installAppHarness();

  it("gives every panel a row and a column, so the board deals itself out a row at a time", async () => {
    render(<App />);
    await enterDashboard();

    const panels = [...document.querySelectorAll<HTMLElement>(".dash-block")];
    expect(panels.length).toBe(13);
    const placed = panels.map((panel) => ({
      row: Number(panel.style.getPropertyValue("--bfe-row")),
      col: Number(panel.style.getPropertyValue("--bfe-col")),
      top: parseFloat(panel.style.top),
      left: parseFloat(panel.style.left)
    }));

    // every panel carries both, and neither is left blank
    expect(placed.every((p) => Number.isFinite(p.row) && Number.isFinite(p.col))).toBe(true);
    // no panel waits longer than the cap — §4's long-list rule, applied to a board
    expect(Math.max(...placed.map((p) => p.row))).toBeLessThanOrEqual(BOARD_RANK_CAP);

    // panels sharing a row band share a row number, and their columns run left to right
    const byTop = new Map<number, typeof placed>();
    for (const panel of placed) byTop.set(panel.top, [...(byTop.get(panel.top) ?? []), panel]);
    for (const [, row] of byTop) {
      expect(new Set(row.map((p) => p.row)).size, "one band, one row number").toBe(1);
      const across = [...row].sort((a, b) => a.left - b.left);
      expect(across.map((p) => p.col)).toEqual([...Array(across.length).keys()]);
    }
    // and a band lower down the page never opens before one above it
    const bands = [...byTop.entries()].sort((a, b) => a[0] - b[0]);
    for (let i = 1; i < bands.length; i += 1) {
      expect(bands[i][1][0].row).toBeGreaterThanOrEqual(bands[i - 1][1][0].row);
    }
  });

  // today's look; the new look's side of this is in look-home.test.tsx
  it.skipIf(lookOn())("writes the greeting one character at a time, and still reads as one line", async () => {
    render(<App />);
    await enterDashboard();

    const greeting = document.querySelector<HTMLElement>(".hs-home-greeting");
    expect(greeting).not.toBeNull();
    // a screen reader gets the whole line once...
    const label = greeting!.querySelector<HTMLElement>("[aria-label]");
    expect(label?.getAttribute("aria-label")).toMatch(/^Good (morning|afternoon|evening), \w+$/);
    // ...and never the letters, which are hidden from it
    // (each word's letters stand in a box of their own, so a line never breaks inside a word)
    const chars = [...label!.querySelectorAll<HTMLElement>("span")].filter((span) => span.childElementCount === 0);
    expect(chars.length).toBe(label!.getAttribute("aria-label")!.length);
    expect(chars.every((c) => c.getAttribute("aria-hidden") === "true")).toBe(true);
    // the text itself is unchanged — the page still says what it said
    expect(greeting!.textContent).toBe(label!.getAttribute("aria-label"));
  });

  it("assembles the chrome once a session, not on every page", async () => {
    // the gate is decided once per module load, so a case that wants the session's
    // FIRST open has to say so — an earlier case in this file has already spent it
    window.sessionStorage.clear();
    __resetOpeningGate();
    render(<App />);
    await enterDashboard();

    expect(document.querySelector(".app-shell.hs-shell")).not.toBeNull();
    // Only the durable fact. `bfm-open` and openingRunning() are both cleared by a
    // real 2.4s timer, and signing in through the form takes longer than that under
    // a loaded full-suite run — asserting either here fails on machine speed rather
    // than on behaviour. motion/AppFrame.test.tsx holds both to fake timers.
    //
    // The flag needs waiting for, though, and for the same reason the others were
    // dropped. AppFrame marks the session inside an effect that returns early when
    // `.app-shell.hs-shell` is not in the DOM yet, and its deps are `[reduce]`, so
    // it does not re-run when the shell arrives — it runs again when AppFrame next
    // renders. Under a loaded full-suite run that lands after this line, which is
    // how it failed twice in a row while passing 16/16 in isolation.
    await waitFor(() => expect(window.sessionStorage.getItem("bf:shell-opened"), "the session is spent").toBe("1"));

    // leaving the Dashboard and coming back does not spend a second opening
    fireEvent.click(screen.getByRole("button", { name: "Home" }));
    expect(window.sessionStorage.getItem("bf:shell-opened")).toBe("1");
    expect(await screen.findByRole("heading", { name: "Pending Approvals" })).toBeInTheDocument();
  });
});
