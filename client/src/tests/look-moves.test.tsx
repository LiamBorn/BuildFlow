/**
 * The movements of the new look (docs/plans/animations/PLAN.md): the page is always already in its new state, each one only goes
 * from where a thing was to where it is, leaves nothing behind, and none of them happens in the look before or with less motion.
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { act, fireEvent, render, waitFor } from "@testing-library/react";
import { useMemo, type ReactElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const chart = vi.hoisted(() => ({ ref: { current: null as HTMLElement | null } }));
const look = vi.hoisted(() => ({ on: true }));
vi.mock("../look/switch", async (own) => ({ ...(await own<typeof LookSwitch>()), lookOn: () => look.on }));
vi.mock("../components/ui/gantt", () => ({
  useGantt: () => chart,
  cssZoomOf: () => 1,
  // ten pixels a day, from the first of June
  getOffset: (at: Date) => (at.getDate() - 1) * 10,
  getWidth: (from: Date, to: Date) => (to.getDate() - from.getDate()) * 10
}));

import { useRings } from "../look/bell";
import { drawn, useDrawn, useFilled } from "../look/charts";
import { GanttMoves, type Wave } from "../look/gantt";
import { finished, landed } from "../look/landing";
import { Rows } from "../look/lists";
import { comeAlive } from "../look/pictures";
import type * as LookSwitch from "../look/switch";
import { useRises } from "../look/rises";
import { saving, showSaved } from "../look/save";
import { SECTIONS } from "../look/sections";
import { Sky } from "../look/Sky";
import { SlidingOut } from "../look/slide";
import { spreadFrom } from "../look/spread";
import { wrong } from "../look/wrong";

const PUBLIC = join(dirname(fileURLToPath(import.meta.url)), "../../public");

type Move = { el: Element; frames: Keyframe[]; options: KeyframeAnimationOptions; end: () => void; stopped: boolean; paused: boolean };
let moves: Move[] = [];
let less = false;
const real = window.matchMedia;
const of = (el: Element | null) => moves.filter((move) => move.el === el);
/** Every place in the layout, by hand: jsdom has none. */
const place = (el: Element, at: Partial<Record<"offsetLeft" | "offsetTop" | "offsetWidth" | "offsetHeight", number>>) => {
  for (const [name, value] of Object.entries(at)) Object.defineProperty(el, name, { configurable: true, get: () => value });
};
const box = (el: Element, left: number, top: number, width: number, height: number) => {
  el.getBoundingClientRect = () => new DOMRect(left, top, width, height);
};
const settled = () => act(async () => undefined);

beforeEach(() => {
  moves = [];
  less = false;
  look.on = true;
  window.matchMedia = (query) => ({ ...real(query), matches: query.includes("prefers-reduced-motion: reduce") && less });
  Element.prototype.animate = function (this: Element, frames: Keyframe[], options: KeyframeAnimationOptions) {
    let end = () => undefined as void;
    const over = new Promise<void>((ok) => (end = () => ok()));
    const move: Move = { el: this, frames, options, end, stopped: false, paused: false };
    moves.push(move);
    const made = {
      id: "",
      finished: over,
      cancel: () => (move.stopped = true),
      pause: () => (move.paused = true),
      play: () => (move.paused = false),
      effect: { getComputedTiming: () => ({ progress: 1 }), updateTiming: () => undefined }
    };
    return made as unknown as Animation;
  } as unknown as typeof Element.prototype.animate;
  Element.prototype.getAnimations = () => [];
  vi.stubGlobal(
    "DOMMatrixReadOnly",
    class {
      m41 = 0;
      m42 = 0;
    }
  );
  vi.stubGlobal(
    "DOMRect",
    class {
      constructor(
        public left: number,
        public top: number,
        public width: number,
        public height: number
      ) {}
      get right() {
        return this.left + this.width;
      }
      get bottom() {
        return this.top + this.height;
      }
    }
  );
});
afterEach(() => {
  window.matchMedia = real;
  vi.unstubAllGlobals();
  Reflect.deleteProperty(Element.prototype, "animate");
  Reflect.deleteProperty(Element.prototype, "getAnimations");
  document.body.replaceChildren();
});

const STILL = [
  ["with less motion", () => (less = true)],
  ["in the look before", () => (look.on = false)]
] as const;

describe("rows of a list", () => {
  const List = ({ names }: { names: string[] }) => (
    <table>
      <Rows fills flies>
        {names.map((name) => (
          <tr key={name}>
            <td>
              <button className="hs-link">{name}</button>
              <span className="hs-progress">
                <span className="hs-progress-track">
                  <i style={{ width: "62%" }} />
                </span>
                <b>62%</b>
              </span>
            </td>
          </tr>
        ))}
      </Rows>
    </table>
  );
  const lay = () => {
    const rows = [...document.querySelectorAll("tr")];
    rows.forEach((row) =>
      Object.defineProperty(row, "offsetTop", { configurable: true, get: () => [...row.parentElement!.children].indexOf(row) * 40 })
    );
    return rows;
  };

  it("glide from their old place to the new one when they are sorted", async () => {
    const { rerender } = render(<List names={["Ash", "Birch", "Cedar"]} />);
    const [ash, birch, cedar] = lay();
    await settled();
    rerender(<List names={["Ash", "Birch", "Cedar"]} />);
    await settled();
    moves = [];
    rerender(<List names={["Cedar", "Birch", "Ash"]} />);
    await settled();
    expect(of(ash)[0].frames[0].transform).toBe("translate(0.0px,-80.0px)");
    expect(of(cedar)[0].frames[0].transform).toBe("translate(0.0px,80.0px)");
    expect(of(cedar)[0].frames[1].transform).toBe("translate(0,0)");
    expect(of(cedar)[0].options.composite).toBe("add");
    expect(of(birch)).toHaveLength(0);
  });

  it("fill their bars to the number they say, and end on exactly that number", async () => {
    const onScreen = vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 100, 80, 8));
    render(<List names={["Ash"]} />);
    onScreen.mockRestore();
    const bar = document.querySelector("i")!;
    expect(of(bar)[0].frames).toEqual([{ width: "0%" }, {}]);
    expect(document.querySelector("b")!.textContent).toBe("0%");
    await waitFor(() => expect(document.querySelector("b")!.textContent).toBe("62%"), { timeout: 3000 });
  });

  it("let a pressed name fly into the field of the panel it opens, and leave nothing behind", async () => {
    render(<List names={["Ash"]} />);
    const panel = document.createElement("div");
    panel.setAttribute("role", "dialog");
    panel.innerHTML = '<input value="Ash" />';
    document.querySelector(".hs-link")!.addEventListener("click", () => document.body.append(panel));
    fireEvent.click(document.querySelector(".hs-link")!);
    await waitFor(() => expect(document.querySelector(".rc-flying")).toHaveTextContent("Ash"));
    expect(document.querySelector(".rc-flying")).toHaveAttribute("aria-hidden", "true");
    await waitFor(() => expect(document.querySelector(".rc-flying")).toBeNull(), { timeout: 3000 });
  });

  it.each(STILL)("are simply there %s", async (_, set) => {
    set();
    const { rerender } = render(<List names={["Ash", "Birch"]} />);
    lay();
    rerender(<List names={["Birch", "Ash"]} />);
    await settled();
    expect(document.querySelector("b")!.textContent).toBe("62%");
    expect(moves).toHaveLength(0);
  });
});

describe("a list somebody adds to or deletes from", () => {
  const List = ({ shown, all }: { shown: string[]; all: string[] }) => (
    <div className="hs-table-wrap">
      <table className="hs-table">
        <Rows all={all}>
          {shown.map((name) => (
            <tr key={name}>
              <td>
                <b>{name}</b>
              </td>
            </tr>
          ))}
        </Rows>
      </table>
    </div>
  );
  const row = (name: string) => [...document.querySelectorAll("tr")].find((tr) => tr.textContent === name)!;

  it("lets a new row drop in and glow once, and only that one", async () => {
    const { rerender } = render(<List shown={["Ash", "Birch"]} all={["Ash", "Birch"]} />);
    await settled();
    moves = [];
    rerender(<List shown={["Ash", "Cedar", "Birch"]} all={["Ash", "Birch", "Cedar"]} />);
    const cell = row("Cedar").cells[0];
    // the glow goes out into whatever colour the tile has
    expect(of(cell)[0].frames.at(-1)).toEqual({});
    expect(of(cell.firstElementChild)[0].frames[0]).toEqual({ opacity: 0, transform: "translateY(-10px)" });
    expect(of(row("Ash").cells[0])).toHaveLength(0);
  });

  it("lets a deleted row slide out as a picture nobody can press or hear, and takes it away again", async () => {
    const { rerender } = render(<List shown={["Ash", "Birch"]} all={["Ash", "Birch"]} />);
    rerender(<List shown={["Birch"]} all={["Birch"]} />);
    const ghost = document.querySelector(".rc-leaving")!;
    expect(ghost).toHaveTextContent("Ash");
    expect(ghost).toHaveAttribute("aria-hidden", "true");
    expect(ghost).toHaveAttribute("inert");
    expect(document.querySelectorAll(".hs-table:not(.rc-leaving) tr")).toHaveLength(1);
    of(ghost)[0].end();
    await waitFor(() => expect(document.querySelector(".rc-leaving")).toBeNull());
  });

  it("does neither for a search, another page, the first load or an import", async () => {
    const names = Array.from({ length: 9 }, (_, i) => `Tree ${i}`);
    const { rerender } = render(<List shown={[]} all={[]} />);
    rerender(<List shown={["Ash", "Birch"]} all={["Ash", "Birch"]} />);
    rerender(<List shown={["Ash"]} all={["Ash", "Birch"]} />);
    rerender(<List shown={["Birch"]} all={["Ash", "Birch"]} />);
    rerender(<List shown={["Birch", ...names]} all={["Ash", "Birch", ...names]} />);
    rerender(<List shown={["Ash"]} all={["Ash"]} />);
    await settled();
    expect(document.querySelector(".rc-leaving")).toBeNull();
    expect(moves.filter((move) => move.frames.some((frame) => "backgroundColor" in frame))).toHaveLength(0);
  });

  it("carries one gray along behind the row under the mouse, and none for a finger", async () => {
    render(<List shown={["Ash", "Birch"]} all={["Ash", "Birch"]} />);
    const over = (name: string, pointerType: string) => {
      const event = Object.assign(new MouseEvent("pointerover", { bubbles: true }), { pointerType });
      act(() => void row(name).cells[0].dispatchEvent(event));
    };
    place(row("Birch"), { offsetTop: 40, offsetHeight: 40 });
    over("Ash", "touch");
    expect(document.querySelector(".rc-row-gray")).toBeNull();
    over("Ash", "mouse");
    over("Birch", "mouse");
    const grays = document.querySelectorAll<HTMLElement>(".rc-row-gray");
    expect(grays).toHaveLength(1);
    expect(grays[0].style.transform).toBe("translateY(40px)");
    expect(grays[0]).toHaveAttribute("aria-hidden", "true");
    expect(document.querySelector("tbody")!.dataset.gray).toBe(""); // so the rows' own gray steps aside
    act(() => void document.querySelector("tbody")!.dispatchEvent(new MouseEvent("pointerleave")));
    expect(grays[0].style.opacity).toBe("0");
  });

  it.each(STILL)("simply changes %s", async (_, set) => {
    set();
    const { rerender } = render(<List shown={["Ash", "Birch"]} all={["Ash", "Birch"]} />);
    rerender(<List shown={["Birch", "Cedar"]} all={["Birch", "Cedar"]} />);
    await settled();
    expect(moves).toHaveLength(0);
    expect(document.querySelector(".rc-leaving")).toBeNull();
    expect(document.querySelector("tbody")!.dataset.gray).toBeUndefined(); // the row's own gray stays
  });
});

describe("a box that is wrong", () => {
  const frame = () => act(async () => new Promise<void>((ok) => requestAnimationFrame(() => ok())));
  const Form = ({ bad }: { bad: boolean }) => (
    <form onSubmit={(event) => event.preventDefault()}>
      <input aria-label="Finish" {...wrong(bad)} />
      <input aria-label="Notes" />
      <button>Save</button>
    </form>
  );
  const box = () => document.querySelector("input")!;

  it("shakes with a red edge when the form is sent, again when it is sent again, and only that one", async () => {
    render(<Form bad />);
    await frame();
    expect(moves).toHaveLength(0); // not while somebody is still filling it in
    fireEvent.submit(document.querySelector("form")!);
    await frame();
    expect(of(box()).map((move) => Object.keys(move.frames[0])[0])).toEqual(["translate", "boxShadow"]);
    expect(moves).toHaveLength(2);
    await act(async () => new Promise<void>((ok) => setTimeout(ok, 400)));
    fireEvent.submit(document.querySelector("form")!);
    await frame();
    expect(of(box())).toHaveLength(4);
  });

  it("shakes when only the server finds it wrong, unless somebody is typing again", async () => {
    const { rerender } = render(<Form bad={false} />);
    fireEvent.submit(document.querySelector("form")!);
    await frame();
    rerender(<Form bad />);
    await settled();
    expect(of(box())).toHaveLength(2);
    rerender(<Form bad={false} />);
    fireEvent.submit(document.querySelector("form")!);
    fireEvent.input(box());
    moves = [];
    rerender(<Form bad />);
    await settled();
    expect(moves).toHaveLength(0);
  });

  it("shakes when the browser itself finds it empty", () => {
    render(<input aria-label="Name" required />);
    (document.querySelector("input") as HTMLInputElement).checkValidity();
    expect(of(document.querySelector("input"))).toHaveLength(2);
  });

  it.each(STILL)("is only marked %s", async (_, set) => {
    set();
    render(<Form bad />);
    fireEvent.submit(document.querySelector("form")!);
    await frame();
    expect(box()).toHaveAttribute("aria-invalid", "true");
    expect(moves).toHaveLength(0);
  });
});

describe("the bell", () => {
  const Bell = ({ ids }: { ids: string[] }) => {
    const items = useMemo(() => ids.map((id) => ({ id })), [ids]);
    return (
      <button ref={useRings(items, (item) => !item.id.startsWith("old"))}>
        <svg />
        <span className="bubble">{ids.length}</span>
      </button>
    );
  };

  it("rings once for what has come in, and never for what was there or is no news", () => {
    const { rerender } = render(<Bell ids={["a"]} />);
    expect(moves).toHaveLength(0);
    rerender(<Bell ids={["b", "c", "a"]} />);
    expect(of(document.querySelector("svg"))).toHaveLength(1);
    expect(of(document.querySelector(".bubble"))).toHaveLength(1);
    rerender(<Bell ids={["b", "c", "a"]} />);
    rerender(<Bell ids={["b", "a"]} />);
    rerender(<Bell ids={["old 1", "b", "a"]} />);
    expect(moves).toHaveLength(2);
  });

  it.each(STILL)("stays quiet %s", (_, set) => {
    set();
    const { rerender } = render(<Bell ids={["a"]} />);
    rerender(<Bell ids={["b", "a"]} />);
    expect(moves).toHaveLength(0);
  });
});

describe("blocks further down a page", () => {
  type Seen = (at: { block: Element; top: number; height?: number }[]) => void;
  let near: Seen, reached: Seen;
  let watched: Set<Element>[];
  /** Two watchers, as the page makes them: the first looks further down than the second. An edge at 600. */
  beforeEach(() => {
    const made: Seen[] = [];
    watched = [];
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        own = new Set<Element>();
        constructor(tell: IntersectionObserverCallback, { rootMargin }: IntersectionObserverInit) {
          const edge = 600 + Number.parseInt(rootMargin!.split(" ")[2], 10);
          watched.push(this.own);
          made.push((at) =>
            tell(
              at
                .filter(({ block }) => this.own.has(block))
                .map(({ block, top, height = 100 }) => ({
                  target: block,
                  isIntersecting: top < edge && top + height > 0,
                  boundingClientRect: { top, bottom: top + height, height },
                  rootBounds: { top: 0, bottom: edge }
                })) as unknown as IntersectionObserverEntry[],
              this as unknown as IntersectionObserver
            )
          );
          [near, reached] = made;
        }
        observe = (el: Element) => void this.own.add(el);
        unobserve = (el: Element) => void this.own.delete(el);
        disconnect = () => this.own.clear();
      }
    );
  });
  const Page = () => (
    <div ref={useRises(".card")}>
      <i className="card" />
      <i className="card" />
      <i className="card" />
    </div>
  );
  const cards = () => [...document.querySelectorAll(".card")];

  it("wait below the edge and come up when you reach them, the ones on screen are left alone", () => {
    render(<Page />);
    const [first, second, third] = cards();
    act(() => near([first, second, third].map((block, i) => ({ block, top: [100, 700, 2000][i] }))));
    expect(moves.map((move) => move.el)).toEqual([second]);
    expect(moves[0].paused).toBe(true);
    act(() => reached([{ block: second, top: 580 }]));
    expect(moves[0].paused).toBe(false);
    expect(moves[0].stopped).toBe(false);
    expect(watched.some((own) => own.has(second))).toBe(false); // once is enough
  });

  it("are simply there after a jump past them, and for a print", () => {
    render(<Page />);
    const [first, second] = cards();
    act(() =>
      near([
        { block: first, top: 700 },
        { block: second, top: 900 }
      ])
    );
    act(() => near([{ block: first, top: -900 }]));
    expect(of(first)[0].stopped).toBe(true);
    expect(of(second)[0].stopped).toBe(false);
    // scrolled back up, so it is out of reach again: nothing stays unseen that a later jump could pass unnoticed
    act(() => near([{ block: second, top: 1400 }]));
    expect(of(second)[0].stopped).toBe(true);
    act(() => near([{ block: second, top: 900 }]));
    expect(of(second)[1].paused).toBe(true);
    act(() => void window.dispatchEvent(new Event("beforeprint")));
    expect(of(second)[1].stopped).toBe(true);
  });

  it.each(STILL)("are simply there %s", (_, set) => {
    set();
    render(<Page />);
    expect(watched).toHaveLength(0);
    expect(moves).toHaveLength(0);
  });
});

describe("the sky", () => {
  const point = (pointerType: string) =>
    act(async () => {
      const event = Object.assign(new MouseEvent("pointermove", { clientX: window.innerWidth, clientY: 380 }), { pointerType });
      window.dispatchEvent(event);
      await new Promise<void>((ok) => requestAnimationFrame(() => requestAnimationFrame(() => ok())));
    });
  const shown = () => {
    vi.stubGlobal("fetch", async () => ({ ok: false }));
    render(<Sky kind="blue" room={380} art="/look/hat.svg" />);
    box(document.querySelector(".rc-sky")!, 0, 0, 900, 380);
    return {
      stars: [...document.querySelectorAll<SVGElement>(".rc-sky-stars svg")],
      picture: document.querySelector<HTMLElement>(".rc-sky-bob > div")!
    };
  };

  it("has depth under the mouse: near stars go further than far ones, the picture leans the other way", async () => {
    const { stars, picture } = shown();
    await point("mouse");
    const x = (el: HTMLElement | SVGElement) => Number.parseFloat(el.style.translate);
    const bySize = [...stars].sort((a, b) => Number.parseFloat(a.style.width) - Number.parseFloat(b.style.width));
    expect(x(bySize.at(-1)!)).toBeLessThan(x(bySize[0]));
    expect(x(bySize[0])).toBeLessThan(0);
    expect(x(picture)).toBeGreaterThan(0);
  });

  it("keeps still for a finger", async () => {
    const { picture } = shown();
    await point("touch");
    expect(picture.style.translate).toBe("");
  });

  it.each(STILL)("keeps still %s", async (_, set) => {
    set();
    const { picture } = shown();
    await point("mouse");
    expect(picture.style.translate).toBe("");
  });
});

describe("Light and Dark", () => {
  const root = document.documentElement;
  const spreads = vi.fn();
  beforeEach(() => {
    root.dataset.rcMode = "light";
    spreads.mockReset();
    Object.assign(document, {
      startViewTransition: (change: () => void) => {
        spreads();
        change();
        return { ready: Promise.resolve(), finished: new Promise<void>((ok) => setTimeout(ok, 5)) };
      }
    });
  });
  afterEach(() => {
    Reflect.deleteProperty(document, "startViewTransition");
    delete root.dataset.rcMode;
  });
  const press = (mode: string) => {
    const change = vi.fn();
    const button = document.createElement("button");
    box(button, 100, 200, 40, 20);
    spreadFrom(button, mode, change);
    expect(change).toHaveBeenCalledTimes(1);
  };

  it("open from the middle of the button that was pressed", async () => {
    press("dark");
    await settled();
    expect(moves[0].options.pseudoElement).toBe("::view-transition-new(root)");
    expect(moves[0].frames[0]).toEqual({ clipPath: "circle(0px at 120px 210px)" });
    await waitFor(() => expect("rcSpreads" in root.dataset).toBe(false));
  });

  it("change at once when the page already looks like that, and in a browser that can't", () => {
    press("light");
    Reflect.deleteProperty(document, "startViewTransition");
    press("dark");
    expect(spreads).not.toHaveBeenCalled();
  });

  it.each(STILL)("change at once %s", (_, set) => {
    set();
    press("dark");
    expect(spreads).not.toHaveBeenCalled();
  });
});

describe("the Kanban", () => {
  const board = () => {
    document.body.innerHTML = `<div class="sched-kanban"><div class="sched-kan-lane"><i class="sched-kan-dot"></i><div class="sched-kan-cards">
      <article class="sched-kan-card" data-job="a"></article><article class="sched-kan-card" data-job="b"></article><article class="sched-kan-card" data-job="c"></article>
    </div></div></div>`;
    return [...document.querySelectorAll(".sched-kan-card")];
  };

  it("lets the neighbours give as a card lands, away from it on both sides", async () => {
    const [a, b, c] = board();
    await landed("b");
    expect(of(a)[0].frames[1].translate).toBe("0 -5px");
    expect(of(c)[0].frames[1].translate).toBe("0 5px");
    expect(of(b)).toHaveLength(0);
  });

  it("gives a finished job its check and its burst, over the board, and takes them away again", async () => {
    board();
    finished("b");
    const layer = document.querySelector(".rc-finish")!;
    expect(layer).toHaveAttribute("aria-hidden", "true");
    expect(layer.querySelectorAll("i")).toHaveLength(14);
    moves.forEach((move) => move.end());
    await waitFor(() => expect(document.querySelector(".rc-finish")).toBeNull());
  });

  it.each(STILL)("waits for nothing and shows no burst %s", async (_, set) => {
    set();
    board();
    await landed("b");
    finished("b");
    expect(moves).toHaveLength(0);
    expect(document.querySelector(".rc-finish")).toBeNull();
  });
});

describe("the months", () => {
  const Month = ({ at }: { at: string }) => (
    <div>
      <SlidingOut of=".grid" at={at} far />
      <div className="grid" id="grid" data-at={at} ref={(el) => void (el && place(el, { offsetWidth: 700 }))} />
    </div>
  );
  const start = (move: Move) => move.frames[0].transform;

  it("slide the way you go: the next one in from the right, the one before from the left", () => {
    const { rerender } = render(<Month at="2026-06" />);
    const grid = document.querySelector("#grid");
    rerender(<Month at="2026-07" />);
    expect(start(of(grid)[0])).toBe("translateX(714px)");
    rerender(<Month at="2026-06" />);
    expect(start(of(grid)[1])).toBe("translateX(-714px)");
  });

  it("leave a copy without a name, a voice or a hand, and only until it is out", async () => {
    const { rerender } = render(<Month at="2026-06" />);
    rerender(<Month at="2026-07" />);
    const holder = document.querySelector(".rc-slid")!;
    expect(holder).toHaveAttribute("aria-hidden", "true");
    expect(holder).toHaveAttribute("inert");
    expect(holder.children).toHaveLength(1);
    expect(document.querySelectorAll("#grid")).toHaveLength(1);
    moves.forEach((move) => move.end());
    await waitFor(() => expect(holder.children).toHaveLength(0));
  });

  it.each(STILL)("are simply there %s", (_, set) => {
    set();
    const { rerender } = render(<Month at="2026-06" />);
    rerender(<Month at="2026-07" />);
    expect(moves).toHaveLength(0);
    expect(document.querySelector(".rc-slid")!.children).toHaveLength(0);
  });
});

describe("the Gantt", () => {
  const jobs = [{ id: "a" }, { id: "b" }];
  const lay = (a: [number, number], b: [number, number]) => {
    const [one, two] = document.querySelectorAll(".gantt-feature");
    box(one, a[0], 40, a[1], 20);
    box(two, b[0], 80, b[1], 20);
  };
  type Shown = { scale?: string; week?: string | null; rows?: { id: string }[]; wave?: Wave | null };
  const Chart = ({ scale = "month 100", week = null, rows = jobs, wave = null }: Shown) => (
    <GanttMoves scale={scale} week={week} rows={rows} wave={wave} />
  );
  beforeEach(() => {
    const el = document.createElement("div");
    el.innerHTML = `<div class="gantt-timeline"><div data-row="a"><div class="gantt-feature" data-feature-id="a"></div></div><div data-row="b"><div class="gantt-feature" data-feature-id="b"></div></div></div>`;
    document.body.append(el);
    box(el, 0, 0, 900, 400);
    Object.defineProperty(el, "clientWidth", { value: 900 });
    el.querySelectorAll("[data-row]").forEach((row, i) => box(row, 0, 40 + i * 40, 900, 40));
    chart.ref.current = el;
    lay([100, 200], [300, 100]);
  });

  it("opens by date, also where the chart around it is ready only after it, and never twice", async () => {
    chart.ref.current = null;
    const Page = () => (
      <div
        className="gantt"
        ref={(el) => {
          if (el && !el.dataset.laid) {
            el.dataset.laid = "";
            box(el, 0, 0, 900, 400);
            Object.defineProperty(el, "clientWidth", { value: 900 });
            el.querySelectorAll("[data-feature-id]").forEach((bar, i) => box(bar, [300, 100][i], 40 + i * 40, 100, 20));
          }
          chart.ref.current = el;
        }}
      >
        <div className="gantt-feature" data-feature-id="a" />
        <div className="gantt-feature" data-feature-id="b" />
        <Chart />
      </div>
    );
    for (const inDevelopment of [false, true]) {
      moves = [];
      const { unmount, container } = render(<Page />, { reactStrictMode: inDevelopment });
      await settled();
      // the sheet's own opening stays away for good: it would start again whenever a mark on a bar goes
      expect(container.querySelector<HTMLElement>(".gantt")!.dataset.moves).toBe("");
      const [a, b] = ["a", "b"].map((id) => of(container.querySelector(`[data-feature-id="${id}"]`)));
      expect([a, b].map((all) => all.length)).toEqual([1, 1]);
      expect(Number(a[0].options.delay)).toBeGreaterThan(Number(b[0].options.delay));
      unmount();
    }
  });

  it("stretches its bars from the old scale to the new one", async () => {
    const { rerender } = render(<Chart />);
    await settled();
    moves = [];
    const now = vi.spyOn(window, "queueMicrotask").mockImplementation((go) => {
      lay([150, 400], [550, 200]); // the chart is laid out anew within the same commit
      Promise.resolve().then(go);
    });
    rerender(<Chart scale="month 200" />);
    await settled();
    now.mockRestore();
    const [bar] = of(document.querySelector('[data-feature-id="b"]'));
    expect(bar.frames).toEqual([
      { transform: "translateX(-250.0px)", width: "100.0px" },
      { transform: "none", width: "200.0px" }
    ]);
  });

  describe("a move that takes linked jobs along", () => {
    const june = (day: number) => new Date(2026, 5, day);
    const wave: Wave = [
      { id: "a", step: 0, days: 2, startAt: june(1), endAt: june(3) },
      { id: "b", step: 1, days: 3, startAt: june(4), endAt: june(6) }
    ];
    const bar = (id: string) => document.querySelector<HTMLElement>(`[data-feature-id="${id}"]`)!;
    /** The drop: the bar in the hand is let go, and the one behind it gets its new dates in the same commit. */
    const drop = async (rerender: (ui: ReactElement) => void) => {
      bar("a").classList.add("is-dragging");
      const now = vi.spyOn(window, "queueMicrotask").mockImplementation((go) => {
        bar("a").classList.remove("is-dragging");
        bar("b").style.left = "330px";
        lay([100, 200], [330, 100]);
        Promise.resolve().then(go);
      });
      rerender(<Chart rows={[...jobs]} wave={wave} />);
      await settled();
      now.mockRestore();
    };

    it("plays them after it, with an outline where each was and how far it went", async () => {
      const { rerender } = render(<Chart />);
      await settled();
      moves = [];
      await drop(rerender);
      const [slides] = of(bar("b"));
      expect(slides.frames[0].transform).toBe("translateX(-30.0px)");
      expect(Number(slides.options.delay)).toBeGreaterThan(0);
      expect([...document.querySelectorAll(".rc-along")].map((tag) => tag.textContent)).toEqual(["+2 days", "+3 days"]);
      const was = document.querySelectorAll<HTMLElement>(".rc-was");
      expect([was[1].style.left, was[1].style.width]).toEqual(["30px", "20px"]);
      expect(document.querySelectorAll('.rc-was:not([aria-hidden="true"]), .rc-along:not([aria-hidden="true"])')).toHaveLength(0);
    });

    it("plays on when the server's copy of it arrives, and clears up when something else moves", async () => {
      const { rerender } = render(<Chart />);
      await settled();
      moves = [];
      await drop(rerender);
      const [slides] = of(bar("b"));
      rerender(<Chart rows={[...jobs]} wave={wave} />);
      await settled();
      expect(slides.stopped).toBe(false);
      rerender(<Chart scale="month 200" rows={[...jobs]} wave={wave} />);
      await settled();
      expect(slides.stopped).toBe(true);
      expect(document.querySelectorAll(".rc-was, .rc-along")).toHaveLength(0);
    });

    it.each(STILL)("is simply there %s", async (_, set) => {
      set();
      const { rerender } = render(<Chart />);
      await drop(rerender);
      expect(moves).toHaveLength(0);
      expect(document.querySelectorAll(".rc-was, .rc-along")).toHaveLength(0);
    });
  });

  it("does not let bars travel when a filter shows other jobs", async () => {
    const { rerender } = render(<Chart />);
    await settled();
    moves = [];
    rerender(<Chart rows={[{ id: "b" }]} />);
    await settled();
    expect(moves).toHaveLength(0);
  });

  it.each(STILL)("is simply there %s", async (_, set) => {
    set();
    const { rerender } = render(<Chart />);
    rerender(<Chart scale="month 200" />);
    await settled();
    expect(moves).toHaveLength(0);
  });
});

describe("the charts on Reports", () => {
  const Bars = ({ months, x }: { months: string[]; x: (i: number) => number }) => (
    <div ref={useDrawn(months)} data-testid="chart">
      <svg>
        <g className="recharts-bar">
          {months.map((month, i) => (
            <path
              key={i}
              className="recharts-rectangle"
              data-month={month}
              d={`M${x(i)}`}
              {...{ x: x(i), y: 50, width: 20, height: 100 }}
            />
          ))}
        </g>
      </svg>
    </div>
  );
  let seen: (ratio: number) => void;
  beforeEach(() => {
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        constructor(tell: (all: unknown[]) => void) {
          seen = (ratio) => tell([{ isIntersecting: ratio > 0, intersectionRatio: ratio, intersectionRect: { height: ratio * 100 } }]);
        }
        observe() {}
        disconnect() {}
      }
    );
  });

  it("wait until you get there, and keep each month's column when the period changes", async () => {
    const view = render(<Bars months={["Oct", "Nov", "Dec"]} x={(i) => 60 + i * 40} />);
    const chartBox = view.getByTestId("chart");
    box(chartBox, 0, 2000, 400, 300);
    act(() => seen(0));
    expect(moves.filter((move) => !move.stopped)).toHaveLength(0); // out of sight it stands there finished
    act(() => seen(0.1));
    const held = moves.filter((move) => !move.stopped);
    expect(held).toHaveLength(3);
    expect(held.every((move) => move.paused)).toBe(true);
    act(() => seen(0.6));
    expect(held.some((move) => move.paused)).toBe(false);

    moves = [];
    view.rerender(<Bars months={["Nov", "Dec"]} x={(i) => 60 + i * 60} />);
    await waitFor(() => expect(moves.length).toBeGreaterThan(0));
    const dec = moves.find((move) => move.el.getAttribute("x") === "120")!;
    expect(dec.frames[0].transform).toContain("translate(20.0px,0.0px)"); // December stood at 140
  });

  it("fill the crews' bars once they are in view", () => {
    const Crews = () => (
      <div ref={useFilled("i")}>
        <i />
        <i />
      </div>
    );
    render(<Crews />);
    act(() => seen(1));
    expect(moves.filter((move) => move.el.tagName === "I" && !move.stopped && !move.paused)).toHaveLength(2);
  });

  it("leave the library's own animation alone in the look before", () => {
    expect(drawn()).toEqual({ isAnimationActive: false });
    look.on = false;
    expect(drawn()).toEqual({});
  });
});

describe("a save you can see", () => {
  const button = () => {
    const el = document.createElement("button");
    Object.entries(saving(true)).forEach(([name, value]) => el.setAttribute(name, value));
    el.textContent = "Saving";
    document.body.append(el);
    return el;
  };

  it("turns the ring into a check, and keeps the words for whoever listens", async () => {
    expect(saving(false)).toEqual({});
    const el = button();
    const closed = vi.fn();
    const done = showSaved().then(closed);
    expect(el.dataset.saving).toBe("saved");
    expect(el).toHaveAccessibleName("Saving");
    await settled();
    expect(closed).not.toHaveBeenCalled();
    await done;
    expect(closed).toHaveBeenCalled();
  });

  it("keeps its check in the copy that leaves, and does not draw it a second time", () => {
    const sheet = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "../look/parts.css"), "utf8");
    const at = (selector: string) => sheet.indexOf(`html[data-look="recastable"] ${selector}`);
    const copy = at('.bf-panel-exit button[data-saving="saved"]::after');
    expect(sheet.slice(copy).split("}")[0]).toContain("animation: none;");
    expect(copy).toBeGreaterThan(at('button[data-saving="saved"]::after'));
  });

  it("does not hold a panel somebody has closed meanwhile", async () => {
    const wait = vi.spyOn(window, "setTimeout");
    await showSaved();
    expect(wait).not.toHaveBeenCalled();
    wait.mockRestore();
  });

  it.each(STILL)("holds nothing up %s", async (_, set) => {
    set();
    const el = button();
    await showSaved();
    expect(el.dataset.saving).toBe("");
    expect(moves).toHaveLength(0);
  });
});

describe("the pictures", () => {
  const arts = [...new Set(Object.values(SECTIONS).map(({ art }) => art))];
  const picture = () => {
    const img = document.createElement("img");
    document.body.append(img);
    return img;
  };
  beforeEach(() => {
    Object.defineProperty(SVGElement.prototype, "getTotalLength", { configurable: true, value: () => 100 });
    vi.stubGlobal("fetch", async (src: string) => ({ ok: true, text: async () => readFileSync(join(PUBLIC, src), "utf8") }));
  });
  afterEach(() => {
    Reflect.deleteProperty(SVGElement.prototype, "getTotalLength");
  });

  it.each(arts)("%s does its one thing, once, with its colours kept apart from the others'", async (art) => {
    const img = picture();
    const away = comeAlive(img, `/look/${art}.svg`);
    await waitFor(() => expect(img.nextElementSibling?.tagName.toLowerCase()).toBe("svg"));
    const svg = img.nextElementSibling!;
    expect(img.style.display).toBe("none");
    expect(moves.length).toBeGreaterThan(0);
    for (const move of moves) {
      expect(svg.contains(move.el)).toBe(true);
      expect(move.options.iterations ?? 1).toBe(1);
      expect(Number(move.options.duration) + Number(move.options.delay)).toBeLessThanOrEqual(1900);
    }
    const ids = [...svg.querySelectorAll("[id]")].map((el) => el.id);
    expect(ids.every((id) => id.startsWith(`${art}-`))).toBe(true);
    for (const [, id] of svg.outerHTML.matchAll(/url\((?:&quot;)?#([\w-]+)/g)) expect(ids).toContain(id);
    away();
    expect(img.nextElementSibling).toBeNull();
    expect(img.style.display).toBe("");
  });

  it("stays the picture when the drawing can't be read", async () => {
    vi.stubGlobal("fetch", async () => ({ ok: false }));
    const img = picture();
    comeAlive(img, "/look/nowhere/hat.svg");
    await settled();
    expect(img.nextElementSibling).toBeNull();
    expect(img.style.display).toBe("");
  });

  it.each(STILL)("stays the picture %s", async (_, set) => {
    set();
    const img = picture();
    comeAlive(img, "/look/hat.svg");
    await settled();
    expect(img.nextElementSibling).toBeNull();
    expect(moves).toHaveLength(0);
  });
});
