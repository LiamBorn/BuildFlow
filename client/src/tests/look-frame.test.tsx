/**
 * The frame of the new look, with the switch on: every page opens the way Home does and is reachable from the rail, its section's
 * pill and the phone's More sheet; the drawer, More and Settings take the keyboard and give it back; the pill turns with the arrow keys.
 */
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { act, createEvent, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { enterDashboard, installAppHarness, openHubMenu, state } from "../test/appHarness";
import { bootstrapFixture } from "../test/fixture";

vi.hoisted(() => window.localStorage.setItem("buildflow.look", "recastable"));
import App from "../App";

const PUBLIC = join(dirname(fileURLToPath(import.meta.url)), "../../public");
const PAGES = [
  "Dashboard",
  "Updates",
  "Schedule",
  "Month",
  "Kanban",
  "Gantt Chart",
  "Projects",
  "Crews",
  "Inventory",
  "Field Updates",
  "DelayIQs",
  "Reports",
  "TimeCard"
];

describe("the new look's frame", () => {
  installAppHarness();
  // jsdom lays nothing out, and the focus only goes to what is on screen
  let phone = false;
  const real = window.matchMedia;
  beforeAll(async () => {
    // loaded on demand; settle it first, as dashboard-entrance.test.tsx explains
    await import("../TimeCard");
    window.matchMedia = (query) => ({ ...real(query), matches: phone && query === "(max-width: 767px)" });
    vi.spyOn(HTMLElement.prototype, "getClientRects").mockReturnValue([{}] as unknown as DOMRectList);
  });
  afterAll(() => {
    window.matchMedia = real;
  });
  beforeEach(async ({ task }) => {
    phone = /phone/.test(task.name);
    window.localStorage.setItem("buildflow.look", "recastable");
    // TimeCard is an add-on: without it the frame offers the add-on instead of opening the page
    state.bootstrapPayload = { ...bootstrapFixture, selectedProducts: ["time-cards"] };
    render(<App />);
    await enterDashboard();
  });
  const moreTab = () => within(screen.getByRole("navigation", { name: "Main" })).getByRole("button", { name: "More" });
  const drawer = () => document.querySelector<HTMLElement>(".rc-drawer")!;

  it("wears the look, and keeps the rail, Settings and the person where they are", () => {
    expect(document.documentElement.dataset.look).toBe("recastable");
    expect(screen.getByRole("navigation", { name: "Hubs" })).toBeInTheDocument();
    expect(document.querySelector('.hs-rail-btn[aria-label="Settings"]')).toBeInTheDocument();
    expect(document.querySelector(".reports-user-button")).toBeInTheDocument();
  });

  it("reaches every page from the phone's More sheet, and gives the focus back", async () => {
    const more = moreTab();
    more.focus();
    fireEvent.click(more);
    const sheet = screen.getByRole("dialog", { name: "More" });
    const rows = [...sheet.querySelectorAll(".rc-more-row > span:first-of-type")].map((el) => el.textContent);
    expect(PAGES.filter((page) => !rows.includes(page))).toEqual([]);
    expect(rows).toContain("Settings");
    expect(sheet.contains(document.activeElement)).toBe(true);
    fireEvent.keyDown(window, { key: "Escape" });
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "More" })).toBeNull());
    await waitFor(() => expect(document.activeElement).toBe(more));
  });

  it("opens the feedback form from the phone's More sheet, whatever page is showing", async () => {
    for (const page of ["Dashboard", "Projects"]) {
      fireEvent.click(moreTab());
      fireEvent.click([...document.querySelectorAll<HTMLElement>(".rc-more-row")].find((row) => row.textContent?.startsWith(page))!);
      await waitFor(() => expect(screen.queryByRole("dialog", { name: "More" })).toBeNull());
      fireEvent.click(moreTab());
      fireEvent.click([...document.querySelectorAll<HTMLElement>(".rc-more-row")].find((row) => row.textContent === "Give feedback")!);
      const form = await screen.findByRole("dialog", { name: /feedback|BuildFlow better/i });
      expect(within(form).getByRole("button", { name: /Send feedback/ })).toBeInTheDocument();
      fireEvent.click(within(form).getByRole("button", { name: "Close Give feedback" }));
      await waitFor(() => expect(screen.queryByRole("button", { name: /Send feedback/ })).toBeNull());
    }
  });

  it("opens every page with its title above its figures, from the phone's More sheet", async () => {
    const figures = ".cc-stat-grid, .sched-cpm-stat, .kpi-grid, .hs-kpis, .reports-kpi-grid";
    for (const page of PAGES) {
      fireEvent.click(moreTab());
      fireEvent.click(
        [...document.querySelectorAll<HTMLElement>(".rc-more-row")].find((row) => row.querySelector("span")?.textContent === page)!
      );
      await waitFor(() => expect(screen.queryByRole("dialog", { name: "More" })).toBeNull());
      const scroll = document.querySelector<HTMLElement>(".content-scroll")!;
      const words = page === "Dashboard" ? /Good\s*(morning|afternoon|evening)/ : page === "Schedule" ? /The whole plan/ : new RegExp(page);
      await waitFor(() => expect(scroll.querySelector("h1")?.textContent, page).toMatch(words), { timeout: 8000 });
      expect(scroll.querySelectorAll("h1"), page).toHaveLength(1);
      const first = scroll.querySelector(figures);
      if (page !== "Updates") expect(first, page).not.toBeNull();
      if (first) expect(scroll.querySelector("h1")!.compareDocumentPosition(first) & Node.DOCUMENT_POSITION_FOLLOWING, page).toBeTruthy();
    }
  });

  it("reaches every page from the rail and its menus", async () => {
    const hubs = within(screen.getByRole("navigation", { name: "Hubs" }));
    const found: string[] = [];
    for (const hub of ["Home", "Updates", "Schedule", "Operations", "Resources", "Field", "Reporting", "TimeCard"]) {
      const button = hubs.getByRole("button", { name: new RegExp(`^${hub}`) });
      const own = button.getAttribute("data-tutorial-id");
      if (own) found.push(own.replace("nav-", ""));
      await openHubMenu(button);
      document.querySelectorAll(".hs-flyout [data-tutorial-id]").forEach((el) => found.push(el.getAttribute("data-tutorial-id")!.slice(4)));
    }
    const ids = "dashboard updates schedule month kanban gantt projects crews inventory field delayIQs reports timecard".split(" ");
    expect(ids.filter((id) => !found.includes(id))).toEqual([]);
  });

  it("shows a category's name beside its icon when it is pointed at, and its menu only on that name", async () => {
    const hubs = within(screen.getByRole("navigation", { name: "Hubs" }));
    const operations = hubs.getByRole("button", { name: "Operations" });
    const name = operations.querySelector<HTMLElement>(".rc-rail-name")!;
    // a pill for the eye: the button already says it, and the system's own tooltip would say it twice
    expect(name).toHaveTextContent("Operations");
    expect(name).toHaveAttribute("aria-hidden", "true");
    const rail = document.querySelector<HTMLElement>(".hs-rail")!;
    expect(
      [...rail.querySelectorAll(".hs-rail-btn")].filter((one) => one.hasAttribute("title") || !one.querySelector(".rc-rail-name"))
    ).toEqual([]);
    const menu = () => screen.queryByRole("menu", { name: / menu$/ });
    const wait = (ms: number) => act(() => new Promise((done) => setTimeout(done, ms)));
    fireEvent.mouseEnter(operations.parentElement!);
    await wait(300);
    expect(menu(), "the icon alone opens nothing").toBeNull();
    fireEvent.mouseEnter(name);
    fireEvent.mouseLeave(name);
    await wait(300);
    expect(menu(), "a mouse that only passes over the name opens nothing").toBeNull();
    expect(await openHubMenu(operations)).toHaveAccessibleName("Operations menu");
    expect(operations).toHaveAttribute("aria-expanded", "true");
    // the next category puts it away at once
    fireEvent.mouseEnter(hubs.getByRole("button", { name: /^Field/ }).parentElement!);
    expect(menu()).toBeNull();
    // the name is part of its button: a press on it goes there too
    fireEvent.click(name);
    expect(await screen.findByRole("heading", { level: 1, name: /^Projects/ })).toBeInTheDocument();
  });

  it("opens a category's menu with the right arrow, walks it with the arrows, and gives the focus back with Escape", async () => {
    const operations = within(screen.getByRole("navigation", { name: "Hubs" })).getByRole("button", { name: "Operations" });
    act(() => operations.focus());
    expect(screen.queryByRole("menu", { name: "Operations menu" })).toBeNull();
    fireEvent.keyDown(operations, { key: "ArrowRight" });
    const menu = await screen.findByRole("menu", { name: "Operations menu" });
    const items = within(menu).getAllByRole("menuitem");
    expect(document.activeElement).toBe(items[0]);
    fireEvent.keyDown(document.activeElement!, { key: "ArrowDown" });
    expect(document.activeElement).toBe(items[1]);
    fireEvent.keyDown(document.activeElement!, { key: "ArrowDown" });
    expect(document.activeElement, "round and round").toBe(items[0]);
    fireEvent.keyDown(document.activeElement!, { key: "Escape" });
    expect(document.activeElement).toBe(operations);
    await waitFor(() => expect(screen.queryByRole("menu", { name: "Operations menu" })).toBeNull());
    // the same key goes into a menu that the mouse has opened already
    const again = await openHubMenu(operations);
    fireEvent.keyDown(operations, { key: "ArrowRight" });
    expect(document.activeElement).toBe(within(again).getAllByRole("menuitem")[0]);
  });

  it("opens every page like Home, from the phone's More sheet: a sky, a picture of its own, the bar, and one blue chip", async () => {
    // Updates is a page to read, as Recastable's: its name and the posts (updates-page.test.tsx)
    const pages = PAGES.filter((page) => page !== "Updates");
    const skies: string[] = [];
    const pictures: string[] = [];
    for (const page of pages) {
      fireEvent.click(moreTab());
      fireEvent.click(
        [...document.querySelectorAll<HTMLElement>(".rc-more-row")].find((row) => row.querySelector("span")?.textContent === page)!
      );
      await waitFor(() => expect(screen.queryByRole("dialog", { name: "More" })).toBeNull());
      const scroll = document.querySelector<HTMLElement>(".content-scroll")!;
      const words = page === "Dashboard" ? /Good/ : page === "Schedule" ? /The whole plan/ : new RegExp(`^${page}`);
      await waitFor(() => expect(scroll.querySelector(".rc-hero h1"), page).toHaveAccessibleName(expect.stringMatching(words)), {
        timeout: 8000
      });
      const hero = scroll.querySelector<HTMLElement>(".rc-hero")!;
      const sky = document.querySelector<HTMLElement>(".rc-sky")!;
      expect(sky.dataset.sky, `${page}: the title wears its sky's colour`).toBe(hero.dataset.sky);
      const art = sky.querySelector("img")!.getAttribute("src")!;
      expect(existsSync(join(PUBLIC, art)), `${page}: ${art}`).toBe(true);
      skies.push(sky.dataset.sky!);
      pictures.push(art);
      expect(hero.querySelectorAll(".rc-hero-bar, .rc-hero-filters"), page).toHaveLength(1);
      expect(hero.querySelectorAll(".rc-chip.is-main"), page).toHaveLength(1);
    }
    expect(new Set(pictures).size).toBe(pages.length);
    // Home has a sky of its own; every other page stands under Month's
    const [home, ...others] = skies;
    expect(new Set(others).size).toBe(1);
    expect(others).not.toContain(home);
  });

  it("turns between the pages of a section with its pill, which says how much each holds", async () => {
    fireEvent.click(screen.getByRole("button", { name: /^Operations/ }));
    const pill = await screen.findByRole("radiogroup", { name: "Operations pages" });
    const lit = () => pill.querySelector('[aria-checked="true"]');
    await waitFor(() => expect(lit()?.textContent).toBe(`Projects ${bootstrapFixture.projects.length}`));
    fireEvent.keyDown(lit()!, { key: "ArrowDown" });
    await waitFor(() => expect(lit()?.textContent).toBe(`Crews ${bootstrapFixture.crews.length}`));
    expect(await screen.findByRole("heading", { level: 1, name: "Crews" })).toBeInTheDocument();
    // only the open section's pill is on the page
    expect(screen.getAllByRole("radiogroup", { name: / pages$/ }).filter((one) => !one.inert)).toEqual([pill]);
  });

  it("turns with the wheel over the pill, one page a notch, round and round, in a section of two as well", async () => {
    fireEvent.click(screen.getByRole("button", { name: /^Operations/ }));
    const pill = await screen.findByRole("radiogroup", { name: "Operations pages" });
    const lit = () => pill.querySelector('[aria-checked="true"]')?.textContent?.replace(/\s*\d*$/, "");
    /** Turns the wheel at a moment; false when the page behind the pill is kept from scrolling. */
    const wheel = (deltaY: number, at: number) => {
      const over = pill.querySelector(".rc-pill-hit")!;
      const notch = createEvent.wheel(over, { deltaY });
      Object.defineProperty(notch, "timeStamp", { value: at });
      return fireEvent(over, notch);
    };
    await waitFor(() => expect(lit()).toBe("Projects"));
    expect(within(pill).getAllByRole("radio"), "the second drawings are for the eye only").toHaveLength(2);
    expect(wheel(100, 1000)).toBe(false);
    await waitFor(() => expect(lit()).toBe("Crews"));
    // a flick doesn't skip past: nothing more for 250 ms, and the page doesn't move either
    expect(wheel(100, 1200)).toBe(false);
    expect(lit()).toBe("Crews");
    // on in the same direction, round to the first; and back
    wheel(100, 1260);
    await waitFor(() => expect(lit()).toBe("Projects"));
    wheel(-100, 1600);
    await waitFor(() => expect(lit()).toBe("Crews"));
  });

  it("turns the list at once with the wheel, and opens only the page it comes to rest on", async () => {
    const hub = (name: string) => document.querySelector(`.hs-rail-slot[data-hub="${name}"] .hs-rail-btn`)!;
    fireEvent.click(hub("schedule"));
    const pill = await screen.findByRole("radiogroup", { name: "Schedule pages" });
    const lit = () => pill.querySelector('[aria-checked="true"]')?.textContent?.trim();
    const title = () => document.querySelector(".rc-hero-title")?.textContent ?? "";
    await waitFor(() => expect(title()).toMatch(/whole plan/i));
    const seen = new Set<string>();
    const watch = new MutationObserver(() => seen.add(title()));
    watch.observe(document.body, { childList: true, subtree: true });
    const wheel = (deltaY: number, at: number) => {
      const over = pill.querySelector(".rc-pill-hit")!;
      const notch = createEvent.wheel(over, { deltaY });
      Object.defineProperty(notch, "timeStamp", { value: at });
      fireEvent(over, notch);
      return lit();
    };
    // the name is in the lens straight away, the page isn't open yet
    expect(wheel(100, 1000)).toBe("Month");
    expect(wheel(100, 1300)).toBe("Kanban");
    expect(title()).toMatch(/whole plan/i);
    await waitFor(() => expect(title()).toMatch(/^Kanban/));
    expect(
      [...seen].some((one) => /^Month/.test(one)),
      "Month was only rolled past"
    ).toBe(false);
    expect(lit()).toBe("Kanban");

    // pressed something else before it opened: that page is dropped and the list goes back
    expect(wheel(100, 5000)).toBe("Gantt");
    fireEvent.pointerDown(document.querySelector(".content-scroll")!);
    expect(lit()).toBe("Kanban");
    // left through the bar at the left
    expect(wheel(100, 6000)).toBe("Gantt");
    fireEvent.click(hub("reporting"));
    await waitFor(() => expect(title()).toMatch(/^Reports/));
    await new Promise((done) => setTimeout(done, 500));
    expect(title()).toMatch(/^Reports/);
    watch.disconnect();
  });

  it("tucks the bar at the left into its edge and pops it back out, with the focus on the arrow that is left", async () => {
    const shell = document.querySelector<HTMLElement>(".app-shell")!;
    const black = document.querySelector(".rc-rail-shape path")!;
    const arrow = (name: string) => screen.getByRole("button", { name });
    fireEvent.click(arrow("Hide the sidebar"));
    expect(shell.dataset.rcRail).toBe("in");
    expect(document.activeElement).toBe(arrow("Show the sidebar"));
    await waitFor(() => expect(shell.dataset.rcRail).toBeUndefined());
    // the tab that stays: level with the pill's, 64 px tall, with the page's colour in its dot
    expect(black.getAttribute("d")).not.toBe("");
    expect(shell.style.getPropertyValue("--rc-tab-y")).toMatch(/px$/);
    expect(arrow("Show the sidebar").dataset.sky).toBeTruthy();
    expect(document.querySelector<HTMLElement>(".bfm-page")!.style.translate, "nothing is left where the movement put it").toBe("");

    fireEvent.click(arrow("Show the sidebar"));
    expect(shell.dataset.rcRail).toBe("out");
    expect(document.activeElement).toBe(arrow("Hide the sidebar"));
    // pressed again before it is out: it turns round
    fireEvent.click(arrow("Hide the sidebar"));
    expect(shell.dataset.rcRail).toBe("in");
    fireEvent.click(arrow("Show the sidebar"));
    await waitFor(() => expect(shell.dataset.rcRail).toBeUndefined(), { timeout: 3000 });
    expect(black.getAttribute("d"), "the bar's own black again").toBe("");
    expect(document.querySelector<HTMLElement>(".hs-rail")!.style.clipPath).toBe("");
  });

  it("opens the bookmarks drawer with the focus inside, and Escape puts it back", async () => {
    const opener = document.querySelector<HTMLButtonElement>(".rc-top-left")!;
    opener.focus();
    fireEvent.click(opener);
    expect(document.querySelector<HTMLElement>(".app-shell")!.dataset.rcDrawer).toBe("open");
    expect(drawer().contains(document.activeElement)).toBe(true);
    fireEvent.keyDown(window, { key: "Escape" });
    expect(document.querySelector<HTMLElement>(".app-shell")!.dataset.rcDrawer).toBe("shut");
    await waitFor(() => expect(document.activeElement).toBe(opener));
  });

  it("opens Settings as a window over the page, which stays where it was", async () => {
    const gear = document.querySelector<HTMLButtonElement>('.hs-rail-btn[aria-label="Settings"]')!;
    gear.focus();
    fireEvent.click(gear);
    const box = await screen.findByRole("dialog", { name: "Settings" });
    expect(box.contains(document.activeElement)).toBe(true);
    expect(document.querySelector<HTMLElement>(".hs-body")!.closest("[aria-hidden='true']")).not.toBeNull();
    expect(document.querySelector(".content-scroll")!.textContent).toMatch(/Good\s*(morning|afternoon|evening)/);
    fireEvent.keyDown(window, { key: "Escape" });
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Settings" })).toBeNull());
    await waitFor(() => expect(document.activeElement).toBe(gear));
  });

  it("sets the program in the font picked in Settings, and goes back to its own with Inter", async () => {
    const family = () => document.documentElement.style.getPropertyValue("--rc-font");
    expect(family(), "tokens.css decides until somebody picks").toBe("");
    fireEvent.click(document.querySelector<HTMLButtonElement>('.hs-rail-btn[aria-label="Settings"]')!);
    const fonts = within(await screen.findByRole("dialog", { name: "Settings" })).getByLabelText("Fonts");
    fireEvent.change(fonts, { target: { value: "lora" } });
    await waitFor(() => expect(family()).toMatch(/^"Lora", Georgia/));
    fireEvent.change(fonts, { target: { value: "inter" } });
    await waitFor(() => expect(family()).toBe(""));
  });

  it("turns the Schedule pages with the pill's arrow keys, round and round", async () => {
    act(() => {
      window.location.hash = "#schedule";
    });
    const pill = document.querySelector<HTMLElement>(".rc-pill")!;
    const lit = () => pill.querySelector('[aria-checked="true"]')?.textContent?.trim();
    await waitFor(() => expect(lit()).toBe("Schedule"));
    fireEvent.keyDown(pill.querySelector('[aria-checked="true"]')!, { key: "ArrowDown" });
    await waitFor(() => expect(lit()).toBe("Month"));
    fireEvent.keyDown(pill.querySelector('[aria-checked="true"]')!, { key: "ArrowUp" });
    await waitFor(() => expect(lit()).toBe("Schedule"));
    fireEvent.keyDown(pill.querySelector('[aria-checked="true"]')!, { key: "ArrowUp" });
    await waitFor(() => expect(lit()).toBe("Gantt"));
  });
});
