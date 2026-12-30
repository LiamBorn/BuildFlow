/**
 * The movements of the new look (docs/plans/animations/PLAN.md): the page is always already in its new state, each one only goes
 * from where a thing was to where it is, leaves nothing behind, and none of them happens in the look before or with less motion.
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { act, fireEvent, render, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const chart = vi.hoisted(() => ({ ref: { current: null as HTMLElement | null } }));
const look = vi.hoisted(() => ({ on: true }));
vi.mock("../look/switch", async (own) => ({ ...(await own<typeof LookSwitch>()), lookOn: () => look.on }));
vi.mock("../components/ui/gantt", () => ({ useGantt: () => chart, cssZoomOf: () => 1 }));

import { drawn, useDrawn, useFilled } from "../look/charts";
import { GanttMoves } from "../look/gantt";
import { finished, landed } from "../look/landing";
import { Rows } from "../look/lists";
import { comeAlive } from "../look/pictures";
import type * as LookSwitch from "../look/switch";
import { saving, showSaved } from "../look/save";
import { SECTIONS } from "../look/sections";
import { SlidingOut } from "../look/slide";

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
      effect: { getComputedTiming: () => ({ progress: 1 }) }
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
  const Chart = ({ scale = "month 100", week = null, rows = jobs }: { scale?: string; week?: string | null; rows?: { id: string }[] }) => (
    <GanttMoves scale={scale} week={week} rows={rows} />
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
