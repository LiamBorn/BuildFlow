/**
 * The charts on Reports in the new look (docs/plans/animations/PLAN.md, 8 and 9): they draw themselves when you get there, and when
 * the period changes every month keeps its own column: it slides to its new place and height, and the line bends into its new shape.
 * The chart library keeps drawing them; its own animation is off, because that one runs while nobody is looking.
 */
import { useLayoutEffect, useRef } from "react";
import { EASE, play } from "./motion";
import { MS, moving, onSight, spring } from "./moves";
import { lookOn } from "./switch";

/** For a <Bar> or <Line>: the library stands still in the new look, whatever moves is ours. */
export const drawn = () => (lookOn() ? { isAnimationActive: false } : {});

type Column = { x: number; foot: number; w: number; h: number };
const CHANGE = 460;
const STEPS = 60;
const all = (root: Element, selector: string) => [...root.querySelectorAll<SVGPathElement>(selector)];
const num = (el: Element, name: string) => Number(el.getAttribute(name)) || 0;
const ticksOf = (root: Element) => all(root, '[class*="xAxis"] text');

/** The columns by series and month: "0 Oct". */
function columnsOf(root: Element, months: string[]) {
  const columns = new Map<string, { el: SVGPathElement; at: Column }>();
  root.querySelectorAll(".recharts-bar").forEach((series, n) => {
    const bars = all(series, "path.recharts-rectangle");
    if (bars.length !== months.length) return;
    bars.forEach((el, i) => {
      const h = num(el, "height");
      columns.set(`${n} ${months[i]}`, { el, at: { x: num(el, "x"), foot: num(el, "y") + h, w: num(el, "width"), h } });
    });
  });
  return columns;
}
const points = (line: SVGPathElement) => {
  const long = line.getTotalLength();
  return Array.from({ length: STEPS + 1 }, (_, i) => line.getPointAtLength((long * i) / STEPS)).map(({ x, y }) => [x, y] as const);
};
type Points = ReturnType<typeof points>;
const path = (way: Points) => `path("M${way.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join("L")}")`;
/** How far a movement has come, its easing counted in. */
const gone = (one: Animation | null | undefined) => (one ? (one.effect?.getComputedTiming().progress ?? 1) : 1);
const between = (a: number, b: number, k: number) => a + (b - a) * k;

/** The first time: the lines of the grid, then the columns one after the other, or the line with its dots. */
function draw(root: Element, months: string[]): Animation[] {
  const made: Animation[] = [];
  const go = (el: Element, frames: Keyframe[], options: KeyframeAnimationOptions) => {
    const one = play(el, frames, { fill: "backwards", ...options });
    if (one) made.push(one);
  };
  all(root, ".recharts-cartesian-grid line").forEach((line, i) =>
    go(line, [{ clipPath: "inset(-2px 100% -2px 0)" }, { clipPath: "inset(-2px 0 -2px 0)" }], {
      duration: 380,
      delay: i * 30,
      easing: EASE.out
    })
  );
  for (const [id, { el }] of columnsOf(root, months)) {
    const [series, month] = [Number(id[0]), months.indexOf(id.slice(2))];
    go(el, [{ transform: "scaleY(0)" }, { transform: "none" }], {
      duration: 560,
      delay: 160 + month * 70 + series * 45,
      easing: spring(0.82)
    });
  }
  const line = root.querySelector<SVGPathElement>(".recharts-line-curve");
  if (line) {
    const long = line.getTotalLength(),
      dash = `${long} ${long}`;
    go(
      line,
      [
        { strokeDasharray: dash, strokeDashoffset: long },
        { strokeDasharray: dash, strokeDashoffset: 0 }
      ],
      {
        duration: 900,
        delay: 200,
        easing: EASE.move
      }
    );
    const dots = all(root, ".recharts-line-dot");
    dots.forEach((dot, i) =>
      go(dot, [{ transform: "scale(0)" }, { transform: "none" }], {
        duration: 260,
        delay: 220 + (i / Math.max(1, dots.length - 1)) * 760,
        easing: spring(0.55)
      })
    );
  }
  return made;
}

/** Watches one chart: the library writes its shapes into the page whenever it likes, and each time this looks what became of them. */
function follow(root: HTMLElement, months: () => string[]) {
  let call: (() => void) | null = null;
  let seen = false;
  const columns = new Map<string, { from: Column; at: Column; move?: Animation | null }>();
  let line: { d: string; from: Points; at: Points; move?: Animation | null } | null = null;
  const time = { duration: CHANGE, easing: EASE.power, fill: "backwards" } as const;

  const shape = () => {
    const now = columnsOf(root, months());
    for (const [id, { el, at }] of now) {
      const old = columns.get(id);
      if (old && Math.abs(old.at.x - at.x) + Math.abs(old.at.w - at.w) + Math.abs(old.at.h - at.h) + Math.abs(old.at.foot - at.foot) < 0.5)
        continue;
      let from: Column = { ...at, h: 0 };
      if (old) {
        const k = gone(old.move);
        old.move?.cancel();
        from = {
          x: between(old.from.x, old.at.x, k),
          foot: between(old.from.foot, old.at.foot, k),
          w: between(old.from.w, old.at.w, k),
          h: between(old.from.h, old.at.h, k)
        };
      }
      const move =
        seen && at.w > 0 && at.h > 0
          ? play(
              el,
              [
                {
                  transform: `translate(${(from.x - at.x).toFixed(1)}px,${(from.foot - at.foot).toFixed(1)}px) scale(${(from.w / at.w).toFixed(4)},${(from.h / at.h).toFixed(4)})`
                },
                { transform: "none" }
              ],
              { ...time, delay: old ? 0 : 90 }
            )
          : null;
      columns.set(id, { from: move ? from : at, at, move });
    }
    for (const id of [...columns.keys()]) if (!now.has(id)) columns.delete(id);

    const curve = root.querySelector<SVGPathElement>(".recharts-line-curve"),
      d = curve?.getAttribute("d");
    if (!curve || !d) line = null;
    else if (line?.d !== d) {
      const at = points(curve);
      let from = at,
        move: Animation | null = null;
      if (line && seen) {
        const k = gone(line.move),
          was = line;
        was.move?.cancel();
        from = was.at.map(([x, y], i) => [between(was.from[i][0], x, k), between(was.from[i][1], y, k)] as const);
        move = play(curve, [{ d: path(from) }, { d: path(at) }], time);
        for (const dot of all(root, ".recharts-line-dot"))
          play(dot, [{ opacity: 0 }, {}], { duration: 160, delay: CHANGE - 80, fill: "backwards" });
        for (const word of ticksOf(root)) play(word, [{ opacity: 0 }, {}], { duration: 200, delay: 120, fill: "backwards" });
      }
      line = { d, from, at, move };
    }
    // the first shapes are in the page: from here on it waits for somebody to come by
    if (!call && (columns.size > 0 || line))
      call = onSight(root, () => {
        seen = true;
        return draw(root, months());
      });
  };
  root.dataset.drawn = "";
  shape();
  const watch = new MutationObserver(shape);
  watch.observe(root, { subtree: true, childList: true, attributes: true, attributeFilter: ["d"] });
  return () => {
    watch.disconnect();
    call?.();
  };
}

/** For the chart's container. `months` are the names under its columns, in their order. */
export function useDrawn(months: string[]) {
  const root = useRef<HTMLDivElement | null>(null);
  const names = useRef(months);
  useLayoutEffect(() => {
    names.current = months;
  }, [months]);
  useLayoutEffect(
    () => (root.current && moving() && typeof MutationObserver !== "undefined" ? follow(root.current, () => names.current) : undefined),
    []
  );
  return root;
}

/** The bars of a list on Reports: they fill from the left, one after the other, when you get there. */
export function useFilled(selector: string) {
  const list = useRef<HTMLDivElement | null>(null);
  useLayoutEffect(() => {
    const el = list.current;
    if (!el || !moving()) return undefined;
    return onSight(el, () =>
      [...el.querySelectorAll(selector)].flatMap(
        (bar, i) =>
          play(bar, [{ clipPath: "inset(0 100% 0 0 round 99px)" }, { clipPath: "inset(0 0% 0 0 round 99px)" }], {
            duration: MS.fill,
            delay: i * 60,
            easing: EASE.power,
            fill: "backwards"
          }) ?? []
      )
    );
  }, [selector]);
  return list;
}
