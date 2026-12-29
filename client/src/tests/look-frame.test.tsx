/**
 * The frame of the new look, with the switch on: every page is reachable from the rail, the list down the side and the phone's
 * More sheet; the drawer, More and Settings take the keyboard and give it back; the pill turns with the arrow keys.
 */
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { enterDashboard, installAppHarness, state } from "../test/appHarness";
import { bootstrapFixture } from "../test/fixture";

vi.hoisted(() => window.localStorage.setItem("buildflow.look", "recastable"));
import App from "../App";

const PAGES = [
  "Dashboard",
  "Bookmarks",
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
      // Bookmarks has always headed its second list, "All pages", the same way
      expect(scroll.querySelectorAll("h1"), page).toHaveLength(page === "Bookmarks" ? 2 : 1);
      const first = scroll.querySelector(figures);
      if (page !== "Bookmarks") expect(first, page).not.toBeNull();
      if (first) expect(scroll.querySelector("h1")!.compareDocumentPosition(first) & Node.DOCUMENT_POSITION_FOLLOWING, page).toBeTruthy();
    }
  });

  it("reaches every page from the rail and its menus", () => {
    const hubs = within(screen.getByRole("navigation", { name: "Hubs" }));
    const found: string[] = [];
    for (const hub of ["Home", "Bookmarks", "Schedule", "Operations", "Resources", "Field", "Reporting", "TimeCard"]) {
      const button = hubs.getByRole("button", { name: new RegExp(`^${hub}`) });
      const own = button.getAttribute("data-tutorial-id");
      if (own) found.push(own.replace("nav-", ""));
      fireEvent.mouseEnter(button.parentElement!);
      document.querySelectorAll(".hs-flyout [data-tutorial-id]").forEach((el) => found.push(el.getAttribute("data-tutorial-id")!.slice(4)));
    }
    const ids = "dashboard bookmarks schedule month kanban gantt projects crews inventory field delayIQs reports timecard".split(" ");
    expect(ids.filter((id) => !found.includes(id))).toEqual([]);
  });

  it("puts the list down the side of the list pages, with the page you are on lit", async () => {
    fireEvent.click(screen.getByRole("button", { name: /^Operations/ }));
    const side = await screen.findByRole("complementary", { name: "Pages" });
    for (const page of ["Projects", "Crews", "Inventory", "Field Updates", "DelayIQs", "Reports", "TimeCard"])
      expect(within(side).getByRole("button", { name: new RegExp(`^${page}`) })).toBeInTheDocument();
    expect(within(side).getByRole("button", { name: /^Projects/ })).toHaveAttribute("aria-current", "page");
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
    const lit = () => pill.querySelector('[aria-checked="true"]')?.textContent;
    await waitFor(() => expect(lit()).toBe("Schedule"));
    fireEvent.keyDown(pill.querySelector('[aria-checked="true"]')!, { key: "ArrowDown" });
    await waitFor(() => expect(lit()).toBe("Month"));
    fireEvent.keyDown(pill.querySelector('[aria-checked="true"]')!, { key: "ArrowUp" });
    await waitFor(() => expect(lit()).toBe("Schedule"));
    fireEvent.keyDown(pill.querySelector('[aria-checked="true"]')!, { key: "ArrowUp" });
    await waitFor(() => expect(lit()).toBe("Gantt"));
  });
});
