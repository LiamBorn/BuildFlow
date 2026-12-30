/**
 * What's new in BuildFlow, in the new look: the list (updates/updates.ts) is in order and points at real pages; the Updates page shows
 * it as posts where the Bookmarks page was; the megaphone has a dot while something is unseen; and the card at the top left of Home
 * shows the newest ones once. Asked for on 2026-12-30: "how the updates are shown on the Recastable ... the same way for BuildFlow".
 */
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, onTestFinished, vi } from "vitest";
import { enterDashboard, installAppHarness, state } from "../test/appHarness";
import { bootstrapFixture } from "../test/fixture";
import { UpdatesPage } from "../updates/UpdatesPage";
import { markSeen, readSeen } from "../updates/seen";
import { NEWS_MAX, UPDATES, UPDATE_ICONS, formatUpdateDate, isUpdateDate, newSince, newsFor, unseenCount } from "../updates/updates";

vi.hoisted(() => window.localStorage.setItem("buildflow.look", "recastable"));
import App from "../App";

const ME = bootstrapFixture.activeUser.id;
const rail = () => within(screen.getByRole("navigation", { name: "Hubs" }));
const megaphone = () => rail().getByRole("button", { name: /^Updates/ });
const card = () => document.querySelector<HTMLElement>(".rc-news");
const cardShown = () => waitFor(() => expect(card()).not.toBeNull(), { timeout: 4000 });

describe("the list of updates", () => {
  it("is newest first, with real days", () => {
    const dates = UPDATES.map((update) => update.date);
    expect(dates.filter((date) => !isUpdateDate(date))).toEqual([]);
    expect(dates).toEqual([...dates].sort().reverse());
  });

  it("gives every update an id of its own, a title, a sentence and a badge that exists", () => {
    const ids = UPDATES.map((update) => update.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.filter((id) => !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id))).toEqual([]);
    for (const { id, title, summary, icon, points } of UPDATES) {
      expect(title.length, id).toBeGreaterThan(3);
      expect(title.length, `${id}: a few words`).toBeLessThanOrEqual(48);
      expect(summary, `${id}: a sentence`).toMatch(/\.$/);
      expect(summary.length, `${id}: fits the card on Home`).toBeLessThanOrEqual(190);
      expect(UPDATE_ICONS, id).toContain(icon);
      if (points) expect(new Set(points).size, `${id}: said once`).toBe(points.length);
    }
  });

  it("knows a day that isn't one, and writes a day the same in every time zone", () => {
    expect(["2026-02-30", "2026-1-05", "soon", ""].filter(isUpdateDate)).toEqual([]);
    expect(formatUpdateDate("2026-12-01")).toBe("Dec 1, 2026");
  });

  it("counts what somebody hasn't seen, and marks nothing New on a first visit", () => {
    expect(unseenCount(null)).toBe(UPDATES.length);
    expect(unseenCount(UPDATES[0].id)).toBe(0);
    expect(unseenCount(UPDATES[2].id)).toBe(2);
    expect(newSince(null)).toEqual([]);
    expect(newSince(UPDATES[2].id)).toEqual([UPDATES[0].id, UPDATES[1].id]);
    // an update that was taken off the list isn't a reason to show all of them again
    expect(unseenCount("no-longer-listed")).toBe(0);
    expect(newSince("no-longer-listed")).toEqual([]);
  });

  it("gives the card the newest few, since it was closed or the page was read, whichever is later", () => {
    expect(newsFor(null, null)).toEqual({ updates: UPDATES.slice(0, NEWS_MAX), more: UPDATES.length - NEWS_MAX });
    expect(newsFor(UPDATES[1].id, null)).toEqual({ updates: [UPDATES[0]], more: 0 });
    expect(newsFor(UPDATES[4].id, UPDATES[1].id).updates).toEqual([UPDATES[0]]);
    expect(newsFor(null, UPDATES[0].id).updates).toEqual([]);
  });
});

describe("the Updates page", () => {
  beforeEach(() => window.localStorage.clear());

  it("has its name, a card that says what it is, and a post for every update", () => {
    render(<UpdatesPage userId="u-1" onOpen={() => {}} />);
    expect(screen.getAllByRole("heading", { level: 1 }).map((one) => one.textContent)).toEqual(["Updates"]);
    const about = screen.getByRole("region", { name: "What’s new" });
    expect(about).toHaveTextContent("Everything added to BuildFlow, newest first, with the day it was built.");
    expect(about).toHaveTextContent(`${UPDATES.length} updates since ${formatUpdateDate(UPDATES[UPDATES.length - 1].date)}`);
    const posts = screen.getAllByRole("article");
    expect(posts.map((post) => within(post).getByRole("heading", { level: 2 }).textContent)).toEqual(UPDATES.map((one) => one.title));
    posts.forEach((post, i) => {
      const { date, summary, points = [], link } = UPDATES[i];
      expect(post.querySelector("time")).toHaveAttribute("datetime", date);
      expect(post).toHaveTextContent(formatUpdateDate(date));
      expect(post).toHaveTextContent(summary);
      expect([...post.querySelectorAll("li")].map((li) => li.textContent)).toEqual([...points]);
      expect(within(post).queryAllByRole("button")).toHaveLength(link ? 1 : 0);
      expect(post.querySelector(".rc-post-tile svg")).not.toBeNull();
    });
  });

  it("marks what came since the last visit New while it is open, and not the next time", () => {
    markSeen("page", "u-1", UPDATES[2].id);
    const first = render(<UpdatesPage userId="u-1" onOpen={() => {}} />);
    const marked = () =>
      [...document.querySelectorAll(".rc-post")]
        .filter((post) => post.querySelector(".rc-new"))
        .map((post) => post.querySelector("h2")!.textContent);
    expect(marked()).toEqual([UPDATES[0].title, UPDATES[1].title]);
    expect(readSeen("page", "u-1"), "seen as soon as it is open").toBe(UPDATES[0].id);
    first.unmount();
    render(<UpdatesPage userId="u-1" onOpen={() => {}} />);
    expect(marked()).toEqual([]);
    // somebody else on the same computer has their own
    expect(readSeen("page", "u-2")).toBeNull();
  });
});

describe("the updates in the program", () => {
  installAppHarness();
  beforeEach(() => {
    window.localStorage.setItem("buildflow.look", "recastable");
    // TimeCard is an add-on: with it, every page an update can point at opens
    state.bootstrapPayload = { ...bootstrapFixture, selectedProducts: ["time-cards"] };
  });
  const start = async () => {
    render(<App />);
    await enterDashboard();
  };

  it("stand in the bar at the left where Bookmarks was, with a dot until the page has been opened", async () => {
    await start();
    expect(rail().queryByRole("button", { name: /^Bookmarks/ })).toBeNull();
    expect(megaphone()).toHaveAccessibleName("Updates (New)");
    fireEvent.click(megaphone());
    expect(await screen.findByRole("heading", { level: 1, name: "Updates" })).toBeInTheDocument();
    await waitFor(() => expect(megaphone()).toHaveAccessibleName("Updates"));
    // the starred pages are kept, behind the button at the top left
    expect(document.querySelector(".rc-top-left")).toHaveTextContent("Bookmarks");
  });

  it("open the page they name, and Settings where they name one of its pages", async () => {
    // a phone's More sheet lists every page
    const real = window.matchMedia;
    window.matchMedia = (query) => ({ ...real(query), matches: query === "(max-width: 767px)" });
    onTestFinished(() => void (window.matchMedia = real));
    await start();
    fireEvent.click(megaphone());
    await screen.findByRole("heading", { level: 1, name: "Updates" });
    fireEvent.click(screen.getAllByRole("button", { name: "Open Preferences" })[0]);
    expect(await screen.findByRole("dialog", { name: "Settings" })).toBeInTheDocument();
    fireEvent.keyDown(window, { key: "Escape" });
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Settings" })).toBeNull());
    // every page an update points at is a page of the program
    fireEvent.click(within(await screen.findByRole("navigation", { name: "Main" })).getByRole("button", { name: "More" }));
    const rows = [...document.querySelectorAll(".rc-more-row > span:first-of-type")].map((row) => row.textContent);
    const names: Record<string, string> = {
      dashboard: "Dashboard",
      schedule: "Schedule",
      month: "Month",
      kanban: "Kanban",
      gantt: "Gantt Chart",
      projects: "Projects",
      crews: "Crews",
      inventory: "Inventory",
      field: "Field Updates",
      delayIQs: "DelayIQs",
      reports: "Reports",
      timecard: "TimeCard",
      settings: "Settings"
    };
    for (const { id, link } of UPDATES) if (link) expect(rows, `${id} opens ${link.page}`).toContain(names[link.page]);
    fireEvent.keyDown(window, { key: "Escape" });
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "More" })).toBeNull());
    fireEvent.click(screen.getAllByRole("button", { name: "Open Projects" })[0]);
    expect(await screen.findByRole("heading", { level: 1, name: "Projects" })).toBeInTheDocument();
  });

  it("show the newest once in a card on Home, one at a time, and leave the old window alone", async () => {
    await start();
    expect(card(), "it lets the greeting come first").toBeNull();
    const field = document.querySelector<HTMLElement>(".rc-hero-field")!;
    act(() => field.focus());
    await cardShown();
    expect(document.activeElement, "it doesn't take the focus").toBe(field);
    expect(screen.queryByRole("button", { name: "Close what's new" }), "today's look has that window").toBeNull();
    const inCard = () => within(card()!);
    const title = () => inCard().getByRole("heading", { level: 2 }).textContent;
    const names = () =>
      inCard()
        .getAllByRole("button")
        .map((button) => button.textContent || button.getAttribute("aria-label"));
    expect(card()).toHaveAccessibleName(UPDATES[0].title);
    expect(card()).toHaveTextContent(`What’s new · ${formatUpdateDate(UPDATES[0].date)} · 1 of ${NEWS_MAX}`);
    expect(names()).toEqual(expect.arrayContaining(["Close what’s new", "All updates", "Next"]));
    fireEvent.click(inCard().getByRole("button", { name: "Next" }));
    expect(title()).toBe(UPDATES[1].title);
    fireEvent.keyDown(card()!, { key: "ArrowRight" });
    expect(title()).toBe(UPDATES[2].title);
    expect(card()).toHaveTextContent(`And ${UPDATES.length - NEWS_MAX} more on the Updates page.`);
    expect(names()).toEqual(expect.arrayContaining(["Back", "Got it"]));
    fireEvent.click(inCard().getByRole("button", { name: "Back" }));
    expect(title()).toBe(UPDATES[1].title);
    fireEvent.keyDown(card()!, { key: "Escape" });
    await waitFor(() => expect(card()).toBeNull());
    expect(readSeen("card", ME)).toBe(UPDATES[0].id);
    // the page hasn't been read: the dot stays
    expect(megaphone()).toHaveAccessibleName("Updates (New)");
  });

  it("open the whole list from the card, and stay away from Home once it has been read", async () => {
    await start();
    await cardShown();
    fireEvent.click(within(card()!).getByRole("button", { name: "All updates" }));
    expect(await screen.findByRole("heading", { level: 1, name: "Updates" })).toBeInTheDocument();
    fireEvent.click(rail().getByRole("button", { name: /^Home/ }));
    await waitFor(() => expect(document.querySelector(".rc-hero-field")).not.toBeNull());
    await act(() => new Promise((done) => setTimeout(done, 1200)));
    expect(card()).toBeNull();
  });
});
