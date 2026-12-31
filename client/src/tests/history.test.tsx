/** The history of changes on the page: Settings › History, a project's own, and Undo. What the server decides is server/test/history*.test.ts. */
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { HistoryLine, HistoryPage } from "@buildflow/shared";
import type * as Api from "../api";
import { HistoryList, dayLabel } from "../history/HistoryList";
import { ProjectHistory, ProjectTabs } from "../history/ProjectHistory";
import { HistoryPane } from "../settings/HistoryPane";
import { SETTINGS_PANES, type SettingsPaneProps } from "../settings/panes";

const api = vi.hoisted(() => ({ apiRequest: vi.fn() }));
vi.mock("../api", async (original) => ({ ...(await original<typeof Api>()), apiRequest: api.apiRequest }));

const now = new Date();
const line = (id: number, over: Partial<HistoryLine> = {}): HistoryLine => ({
  id,
  at: now.toISOString(),
  by: { id: "a-1", name: "Dana Brooks" },
  title: `Change ${id}`,
  project: { id: "p-1", name: "Harborview" },
  changes: [],
  also: [],
  kinds: ["schedule"],
  undo: { state: "can" },
  ...over
});
const page = (lines: HistoryLine[], over: Partial<HistoryPage> = {}): HistoryPage => ({
  lines,
  next: null,
  people: [
    { id: "a-1", name: "Dana Brooks" },
    { id: "a-2", name: "Ana Ruiz" }
  ],
  mayUndo: true,
  ...over
});
/** A paragraph by its whole text, also where a part of it is an element of its own. */
const saying = (text: RegExp) => (_: string, element: Element | null) => element?.tagName === "P" && text.test(element.textContent ?? "");
const asked = () => api.apiRequest.mock.calls.map(([url]) => url as string);
const pane = () => render(<HistoryPane data={{} as SettingsPaneProps["data"]} reload={reload} openView={() => {}} />);
const reload = vi.fn(async () => {});

beforeEach(() => {
  api.apiRequest.mockReset();
  reload.mockClear();
});

describe("the list", () => {
  it("says who, what and when, with the value before and after, day by day", async () => {
    const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1, 8, 41);
    api.apiRequest.mockResolvedValue(
      page([
        line(3, {
          title: "Changed the status and priority of Curb repair",
          changes: [
            { label: "Status", before: "Planned", after: "Ready" },
            { label: "Priority", before: "", after: "High" }
          ],
          also: ["2 bookings moved too"]
        }),
        line(2, {
          at: yesterday.toISOString(),
          by: null,
          fromMac: true,
          title: "Moved Milling from Tue, Jan 5 to Thu, Jan 7",
          changes: [{ label: "Start", before: "Tue, Jan 5", after: "Thu, Jan 7" }]
        })
      ])
    );
    pane();
    const today = await screen.findByRole("region", { name: "Today" });
    expect(within(today).getByText("Changed the status and priority of Curb repair")).toBeInTheDocument();
    expect(within(today).getByText("Status").closest("div")).toHaveTextContent("StatusPlannedReady");
    expect(within(today).getByLabelText("to")).toBeInTheDocument();
    expect(within(today).getByText("2 bookings moved too")).toBeInTheDocument();
    expect(within(today).getByText(saying(/^Dana Brooks, .* · Harborview$/))).toBeInTheDocument();
    const before = screen.getByRole("region", { name: "Yesterday" });
    expect(within(before).getByText(saying(/^BuildFlow, on the Mac, 8:41/))).toBeInTheDocument();
    // the title has both dates already
    expect(within(before).queryByText("Start")).toBeNull();
  });

  it("names the days the way people do", () => {
    const at = new Date(2027, 0, 7, 9);
    expect(dayLabel(new Date(2027, 0, 7, 1).toISOString(), at)).toBe("Today");
    expect(dayLabel(new Date(2027, 0, 6, 23).toISOString(), at)).toBe("Yesterday");
    expect(dayLabel(new Date(2027, 0, 5, 9).toISOString(), at)).toBe("Tue, Jan 5");
    expect(dayLabel(new Date(2026, 11, 31, 9).toISOString(), at)).toBe("Thu, Dec 31, 2026");
  });

  it("shows older changes on a press, and goes on from the first of them", async () => {
    api.apiRequest.mockImplementation(async (url: string) =>
      url.includes("before=2") ? page([line(1)]) : page([line(3), line(2)], { next: 2 })
    );
    pane();
    fireEvent.click(await screen.findByRole("button", { name: "Show older changes" }));
    expect(await screen.findByText("Change 1")).toBeInTheDocument();
    expect(screen.getAllByRole("listitem")).toHaveLength(3);
    expect(screen.queryByRole("button", { name: "Show older changes" })).toBeNull();
    await waitFor(() => expect(screen.getByText("Change 1").closest("li")).toHaveFocus());
  });

  it("says so when there is nothing, and when it couldn't be loaded", async () => {
    api.apiRequest.mockResolvedValueOnce(page([]));
    const { unmount } = pane();
    expect(await screen.findByText(/^Nothing has changed yet\./)).toBeInTheDocument();
    unmount();
    api.apiRequest.mockRejectedValueOnce(new Error("Could not reach the BuildFlow API."));
    pane();
    expect(await screen.findByRole("alert")).toHaveTextContent("Could not reach the BuildFlow API.");
    api.apiRequest.mockResolvedValue(page([line(1)]));
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByText("Change 1")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).toBeNull();
  });
});

describe("finding something", () => {
  it("asks for a word, a person and a kind, all at once", async () => {
    api.apiRequest.mockResolvedValue(page([line(1)]));
    pane();
    await screen.findByText("Change 1");
    expect(asked()).toEqual(["/api/history"]);
    for (const typed of ["c", "curb", "curb repair"])
      fireEvent.change(screen.getByRole("searchbox", { name: "Search the history" }), { target: { value: typed } });
    await waitFor(() => expect(asked()[asked().length - 1]).toBe("/api/history?search=curb+repair"));
    // one question for a word, not one for each letter
    expect(asked().length).toBeLessThan(6);
    fireEvent.change(screen.getByRole("combobox", { name: "Changed by" }), { target: { value: "a-2" } });
    fireEvent.change(screen.getByRole("combobox", { name: "What was changed" }), { target: { value: "money" } });
    await waitFor(() => expect(asked()[asked().length - 1]).toBe("/api/history?search=curb+repair&person=a-2&kind=money"));
  });

  it("throws away an answer that comes too late", async () => {
    let late: (page: HistoryPage) => void = () => {};
    api.apiRequest.mockImplementation((url: string) =>
      url === "/slow" ? new Promise<HistoryPage>((done) => (late = done)) : Promise.resolve(page([line(2, { title: "The right one" })]))
    );
    const { rerender } = render(<HistoryList url="/slow" empty="" onUndone={reload} />);
    rerender(<HistoryList url="/quick" empty="" onUndone={reload} />);
    expect(await screen.findByText("The right one")).toBeInTheDocument();
    late(page([line(1, { title: "The old one" })]));
    await Promise.resolve();
    expect(screen.queryByText("The old one")).toBeNull();
  });
});

describe("Undo", () => {
  it("takes one press: the line says undone, a new one stands on top, and the rest of the page reads again", async () => {
    let done = false;
    api.apiRequest.mockImplementation(async (url: string) => {
      if (url === "/api/history/1/undo") {
        done = true;
        return { ok: true };
      }
      return done
        ? page([line(2, { title: 'Undid "Change 1"' }), line(1, { undo: { state: "done", by: "Ana Ruiz", at: now.toISOString() } })])
        : page([line(1)]);
    });
    pane();
    fireEvent.click(await screen.findByRole("button", { name: "Undo: Change 1" }));
    expect(await screen.findByText('Undid "Change 1"')).toBeInTheDocument();
    const undone = screen.getByText("Change 1").closest("li")!;
    expect(undone).toHaveTextContent("Undone by Ana Ruiz");
    expect(within(undone).queryByRole("button")).toBeNull();
    expect(screen.getByRole("status")).toHaveTextContent("Undone: Change 1");
    expect(reload).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(undone).toHaveFocus());
  });

  it("says why when the server says no, and shows what it is like now", async () => {
    api.apiRequest.mockImplementation(async (url: string) => {
      if (url.endsWith("/undo"))
        throw new Error("Curb repair was changed again later, by Ana Ruiz on Thu, Dec 31. Undoing this would lose that.");
      return page([line(1)]);
    });
    pane();
    fireEvent.click(await screen.findByRole("button", { name: "Undo: Change 1" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("was changed again later, by Ana Ruiz");
    expect(reload).not.toHaveBeenCalled();
    expect(asked().filter((url) => url === "/api/history")).toHaveLength(2);
  });

  it("isn't offered where it can't be, and tells the reason to whoever asks", async () => {
    api.apiRequest.mockResolvedValue(page([line(1, { undo: { state: "cannot", why: "A deleted project can't be put back." } })]));
    pane();
    const ask = await screen.findByRole("button", { name: /^Why can't this be undone\?/ });
    expect(screen.queryByRole("button", { name: /^Undo/ })).toBeNull();
    expect(screen.queryByText("A deleted project can't be put back.")).toBeNull();
    fireEvent.click(ask);
    expect(ask).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText("A deleted project can't be put back.")).toBeInTheDocument();
    fireEvent.click(ask);
    expect(screen.queryByText("A deleted project can't be put back.")).toBeNull();
  });
});

describe("on a project", () => {
  it("is asked for that project only, by kind, and says once who may undo", async () => {
    const why = { state: "cannot", why: "Only the Workspace Owner or an Admin can undo this.", rights: true } as const;
    api.apiRequest.mockResolvedValue(page([line(2, { undo: why }), line(1, { undo: why })], { mayUndo: false, people: [] }));
    render(<ProjectHistory projectId="p 1" onUndone={reload} />);
    expect(await screen.findByText("The Workspace Owner and Admins can undo changes here.")).toBeInTheDocument();
    expect(asked()).toEqual(["/api/history/projects/p%201"]);
    expect(screen.queryByRole("button", { name: /undo/i })).toBeNull();
    // which project it is, is clear
    expect(screen.queryByText(/Harborview/)).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Money" }));
    await waitFor(() => expect(asked()[asked().length - 1]).toBe("/api/history/projects/p%201?kind=money"));
    expect(screen.getByRole("button", { name: "Money" })).toHaveAttribute("aria-pressed", "true");
  });

  it("stands beside the details", async () => {
    const onView = vi.fn();
    render(<ProjectTabs view="details" onView={onView} />);
    expect(screen.getByRole("button", { name: "Details" })).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(screen.getByRole("button", { name: "History" }));
    expect(onView).toHaveBeenCalledWith("history");
  });
});

describe("the page in Settings", () => {
  it("is for the Workspace Owner and Admins", () => {
    const { show, group, label } = SETTINGS_PANES.find(({ id }) => id === "history")!;
    expect({ group, label }).toEqual({ group: "Admin", label: "History" });
    const as = (permission: string) => show!({ activeUser: { permission } } as unknown as SettingsPaneProps["data"]);
    expect([as("owner"), as("admin"), as("member")]).toEqual([true, true, false]);
  });

  it("goes by the login where the person in the team has no level, as in the demo", () => {
    const { show } = SETTINGS_PANES.find(({ id }) => id === "history")!;
    const as = (level: string) => show!({ activeUser: { permission: null }, account: { level } } as unknown as SettingsPaneProps["data"]);
    expect([as("owner"), as("member")]).toEqual([true, false]);
  });
});
