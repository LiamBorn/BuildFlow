import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { useBoardOrder } from "./useBoardOrder";

const setup = () => renderHook(() => useBoardOrder({ settingKey: "schedule:kanban-order", raw: null })).result;

describe("the preview while an item is carried over another section", () => {
  it("draws one preview for one place of the hand, however the items under it move", () => {
    const board = setup();
    const at = { x: 260, y: 40 };
    const read = (overId: string | null, where = at) =>
      act(() => board.current.trackHover({ itemId: "carried", section: "ready", overId, ownSection: "planned", at: where }));
    let drawn = 0;
    board.current.hoverStore.subscribe(() => (drawn += 1));
    // the chase that stopped the page: the slot opens, the card under the hand is another one, the slot moves back…
    for (let i = 0; i < 60; i += 1) read(i % 2 ? null : "under");
    expect(drawn).toBe(1);
    expect(board.current.readHover()).toMatchObject({ section: "ready", overId: "under", from: "planned" });
    read(null, { x: 260, y: 90 });
    expect(drawn).toBe(2);
    expect(board.current.readHover()).toMatchObject({ overId: null });
  });

  it("starts fresh with the next drag, even at the same distance", () => {
    const board = setup();
    const at = { x: 10, y: 10 };
    act(() => board.current.trackHover({ itemId: "a", section: "ready", overId: null, ownSection: "planned", at }));
    act(() => board.current.clearHover());
    expect(board.current.readHover()).toBeNull();
    act(() => board.current.trackHover({ itemId: "b", section: "blocked", overId: null, ownSection: "planned", at }));
    expect(board.current.readHover()).toMatchObject({ itemId: "b", section: "blocked" });
  });
});
