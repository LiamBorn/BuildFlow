/**
 * Every page but Home in Month's design (look/Board.tsx, look/board.css): the head with its stamp, the filters in the big bar, a
 * tile that opens wherever it is pressed, and the foot. What a page says and does is the same as before; these are the new ways to it.
 */
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import App from "../App";
import { BoardFoot, BoardHead, Pages, rangeOf, SortedBy, todayStamp } from "../look/Board";
import { SECTIONS } from "../look/sections";
import { lookOn } from "../look/switch";
import { bootstrapFixture } from "../test/fixture";
import { enterDashboard, installAppHarness, openAppPage } from "../test/appHarness";

describe("the pieces every page is made of", () => {
  it("says which part of a list is shown, how many there are in all and how many are ticked", () => {
    const all = { page: 1, perPage: 25, shown: 7, total: 7, selected: 0 };
    expect(rangeOf(all)).toBe("1–7 of 7");
    expect(rangeOf({ ...all, shown: 2, selected: 1 })).toBe("1–2 of 2 · 7 in all · 1 selected");
    expect(rangeOf({ ...all, page: 3, perPage: 10, shown: 24, total: 24 })).toBe("21–24 of 24");
    expect(rangeOf({ ...all, shown: 0 })).toBe("None of 0 · 7 in all");
  });

  it("stamps the page with a word over a number, which is not read out twice", () => {
    expect(todayStamp(new Date(2026, 11, 30))).toEqual(["Dec", 30]);
    render(<BoardHead stamp={["Crews", 9]} title="All crews" range="1–9 of 9" />);
    expect(screen.getByRole("heading", { level: 2, name: "All crews" })).toBeInTheDocument();
    expect(document.querySelector(".rc-stamp")).toHaveAttribute("aria-hidden", "true");
    expect(document.querySelector(".rc-stamp")).toHaveTextContent("Crews9");
  });

  it("steps through the pages of a list, or goes straight to one, and stops at both ends", () => {
    const pick = vi.fn();
    const { rerender } = render(<Pages page={1} count={3} onPick={pick} />);
    expect(screen.getByRole("button", { name: "Prev" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    fireEvent.change(screen.getByRole("combobox", { name: "Page" }), { target: { value: "3" } });
    expect(pick.mock.calls).toEqual([[2], [3]]);
    rerender(<Pages page={3} count={3} onPick={pick} />);
    expect(screen.getByRole("button", { name: "Next" })).toBeDisabled();
    expect(screen.getByRole("combobox", { name: "Page" })).toHaveDisplayValue("Page 3 of 3");
  });

  it("turns the order round, and explains its colours beside Export in the foot", () => {
    const turn = vi.fn();
    const save = vi.fn();
    render(
      <>
        <SortedBy by="status" down={false} onTurn={turn} />
        <BoardFoot label="Colours" legend={[["green", "On track"]]} onExport={save} />
      </>
    );
    fireEvent.click(screen.getByRole("button", { name: "Sort by status" }));
    expect(turn).toHaveBeenCalledOnce();
    expect(within(screen.getByRole("list", { name: "Colours" })).getByText("On track")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Export" }));
    expect(save).toHaveBeenCalledOnce();
  });

  it("puts every page but Home under Month's sky, each with a picture of its own", () => {
    const { dashboard, ...others } = SECTIONS;
    expect(dashboard.sky).not.toBe(SECTIONS.month.sky);
    expect(new Set(Object.values(others).map((page) => page.sky))).toEqual(new Set([SECTIONS.month.sky]));
    const pictures = Object.values(SECTIONS).map((page) => page.art);
    expect(new Set(pictures).size).toBe(pictures.length);
  });
});

describe.runIf(lookOn())("a list in Month's design", () => {
  installAppHarness();
  const open = async () => {
    render(<App />);
    await enterDashboard();
    await openAppPage("Projects");
    await screen.findByRole("heading", { level: 1, name: /^Projects/ });
  };
  const tiles = () => [...document.querySelectorAll<HTMLElement>(".hs-index-card .hs-table tbody tr")];
  const names = () => tiles().map((tile) => tile.querySelector(".hs-link")?.textContent);

  it("filters from the big bar, says so in its head, and clears it all with one button", async () => {
    await open();
    const all = bootstrapFixture.projects.length;
    // the page's own bar: Home, with its search, is still on its way out
    const bar = document.querySelector<HTMLElement>(".projects-page .rc-hero-bar")!;
    expect(within(bar).queryByRole("button", { name: "Clear filters" })).toBeNull();
    expect(names()).toHaveLength(all);

    const { type } = bootstrapFixture.projects[0];
    const kin = bootstrapFixture.projects.filter((project) => project.type === type).length;
    const select = within(bar)
      .getAllByRole("combobox")
      .find((one) => within(one).queryByRole("option", { name: "All types" }))!;
    fireEvent.change(select, { target: { value: type } });
    await waitFor(() => expect(names()).toHaveLength(kin));
    expect(document.querySelector(".rc-bar-says p")).toHaveTextContent(new RegExp(`of ${kin}\\b`));

    fireEvent.click(within(bar).getByRole("button", { name: "Clear filters" }));
    await waitFor(() => expect(names()).toHaveLength(all));
    expect(within(bar).queryByRole("button", { name: "Clear filters" })).toBeNull();
  });

  it("opens a project wherever its tile is pressed, but not when it is only ticked", async () => {
    await open();
    const [tile] = tiles();
    fireEvent.click(within(tile).getByRole("checkbox"));
    expect(screen.queryByRole("dialog", { name: "Edit Project" })).toBeNull();
    expect(document.querySelector(".rc-bar-says p")).toHaveTextContent("1 selected");
    fireEvent.click(tile.querySelectorAll("td")[4]);
    expect(await screen.findByRole("dialog", { name: "Edit Project" })).toBeInTheDocument();
  });

  it("turns the order round from its head", async () => {
    await open();
    fireEvent.click(screen.getByRole("button", { name: "Name" }));
    const before = names();
    fireEvent.click(screen.getByRole("button", { name: "Sort by name" }));
    await waitFor(() => expect(names()).toEqual([...before].reverse()));
  });

  it("keeps every fact the list had: the place and the address, the forecast, the contract", async () => {
    await open();
    for (const project of bootstrapFixture.projects) {
      const tile = tiles().find((one) => one.querySelector(".hs-link")?.textContent === project.name)!;
      for (const fact of [project.location, project.address, project.type, project.contractType, project.status, project.scheduleHealth])
        if (fact) expect(tile, `${project.name}: ${fact}`).toHaveTextContent(fact);
    }
  });
});
