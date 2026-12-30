/**
 * The Gantt in the new look (docs/plans/animations/PLAN.md, 1, 2 and 5): its bars come in by date when the page opens, stretch
 * to the new scale on a zoom, slide by a week on the arrows, and settle after a move, with the arrows between them bending along.
 * React has already put everything in its new place; this looks at the chart just before that and plays the difference.
 */
import { Component, type RefObject } from "react";
import { cssZoomOf, useGantt } from "../components/ui/gantt";
import { EASE, play } from "./motion";
import { MS, moving, spring } from "./moves";

type Bar = { el: HTMLElement; x: number; w: number };
type Seen = {
  bars: Map<string, Bar>;
  rows: Map<string, { el: HTMLElement; y: number }>;
  arrows: Map<string, SVGPathElement>;
  left: number;
};

/** What is on screen now, where the eye has it: a movement still running is part of that. */
function read(box: HTMLElement): Seen {
  const frame = box.getBoundingClientRect();
  const zoom = cssZoomOf(box);
  const inView = (at: DOMRect) => at.bottom > frame.top - 40 && at.top < frame.bottom + 40;
  const seen: Seen = { bars: new Map(), rows: new Map(), arrows: new Map(), left: box.scrollLeft };
  const bar = (id: string, el: HTMLElement) => {
    const at = el.getBoundingClientRect();
    if (inView(at)) seen.bars.set(id, { el, x: (at.left - frame.left) / zoom, w: at.width / zoom });
  };
  for (const el of box.querySelectorAll<HTMLElement>(".gantt-feature:not(.is-dragging)")) bar(el.dataset.featureId ?? "", el);
  box.querySelectorAll<HTMLElement>(".gantt-group-summary").forEach((el, i) => bar(`group ${i}`, el));
  for (const el of box.querySelectorAll<HTMLElement>("[data-row]")) {
    const at = el.getBoundingClientRect();
    if (inView(at)) seen.rows.set(el.dataset.row ?? "", { el, y: (at.top - frame.top + box.scrollTop) / zoom });
  }
  for (const el of box.querySelectorAll<SVGPathElement>(".gantt-links > path"))
    if (inView(el.getBoundingClientRect())) seen.arrows.set(el.querySelector("title")?.textContent ?? "", el);
  return seen;
}
const bend = (arrow: Element) => getComputedStyle(arrow).getPropertyValue("d");
const shape = (d: string) => d.replace(/[-\d.\s,]+/g, "");

type Props = {
  box: RefObject<HTMLElement | null>;
  /** The scale: another one stretches the bars. */
  scale: string;
  /** The week on show, when the chart shows one: another one slides. */
  week: string | null;
  /** The rows as they are drawn. The same jobs in other places settle; other jobs (a filter) are simply there. */
  rows: readonly { id: string }[];
};
type Was = { how: "stretch" | "slide" | "settle"; seen: Seen; bends: Map<string, string> };
const jobsOf = (rows: Props["rows"]) =>
  rows
    .map((row) => row.id)
    .sort()
    .join();

class Moves extends Component<Props> {
  private live: Animation[] = [];
  private gone = false;

  private play(el: Element, frames: Keyframe[], options: KeyframeAnimationOptions) {
    const one = play(el, frames, { fill: "backwards", ...options });
    if (one) this.live.push(one);
  }
  private stop() {
    for (const one of this.live) one.cancel();
    this.live = [];
  }

  componentDidMount() {
    this.gone = false;
    if (!moving()) return;
    // the chart stands around this one, so React hands over its element only after this; and in development it mounts everything twice
    queueMicrotask(() => {
      const box = this.props.box.current;
      if (this.gone || !box || "moves" in box.dataset) return;
      box.dataset.moves = ""; // the sheet's own openings and transitions step aside
      this.open(box);
    });
  }
  componentWillUnmount() {
    this.gone = true;
  }
  getSnapshotBeforeUpdate(before: Props): Was | null {
    const box = this.props.box.current;
    if (!box || !moving()) return null;
    const how =
      before.scale !== this.props.scale
        ? "stretch"
        : before.week !== this.props.week
          ? "slide"
          : before.rows !== this.props.rows && jobsOf(before.rows) === jobsOf(this.props.rows)
            ? "settle"
            : null;
    if (!how) return null;
    const seen = read(box);
    return { how, seen, bends: new Map(how === "settle" ? [...seen.arrows].map(([id, el]) => [id, bend(el)]) : []) };
  }
  componentDidUpdate(_: Props, __: unknown, was: Was | null) {
    // the chart still fits its columns and finds its place in this same commit; after that, and before the next picture
    if (was) queueMicrotask(() => !this.gone && this.go(was));
  }

  private go({ how, seen, bends }: Was) {
    const box = this.props.box.current;
    if (!box) return;
    this.stop();
    const now = read(box);
    if (how === "slide") {
      const wide = box.clientWidth;
      const by = Math.max(-wide, Math.min(wide, now.left - seen.left));
      const timeline = box.querySelector(".gantt-timeline");
      if (by && timeline)
        this.play(timeline, [{ transform: `translateX(${by}px)` }, { transform: "none" }], { duration: MS.month, easing: EASE.power });
      return;
    }
    const time = how === "stretch" ? { duration: MS.zoom, easing: EASE.power } : { duration: MS.settle, easing: spring(0.86) };
    for (const [id, bar] of now.bars) {
      const old = seen.bars.get(id);
      if (!old || Math.abs(old.x - bar.x) + Math.abs(old.w - bar.w) < 1.5) continue;
      this.play(
        bar.el,
        [
          { transform: `translateX(${(old.x - bar.x).toFixed(1)}px)`, width: `${old.w.toFixed(1)}px` },
          { transform: "none", width: `${bar.w.toFixed(1)}px` }
        ],
        time
      );
    }
    if (how === "stretch") {
      for (const part of box.querySelectorAll(".gantt-content-header, .gantt-columns, .gantt-marker"))
        this.play(part, [{ opacity: 0 }, { opacity: 1 }], { duration: 260, delay: 140, easing: EASE.out });
      this.draw(now, 400);
      return;
    }
    for (const [id, row] of now.rows) {
      const old = seen.rows.get(id);
      if (old && Math.abs(old.y - row.y) > 1.5)
        this.play(row.el, [{ transform: `translateY(${(old.y - row.y).toFixed(1)}px)` }, { transform: "none" }], time);
    }
    for (const [id, arrow] of now.arrows) {
      const old = bends.get(id),
        next = bend(arrow);
      if (old && old !== next && shape(old) === shape(next)) this.play(arrow, [{ d: old }, { d: next }], time);
    }
  }

  /** The arrows draw themselves, one after the other, each with its head at the end. */
  private draw({ arrows }: Seen, from: number) {
    [...arrows.values()].forEach((arrow, i) => {
      const long = arrow.getTotalLength(),
        delay = from + Math.min(i, 16) * 45;
      const dash = `${long} ${long}`;
      this.play(
        arrow,
        [
          { strokeDasharray: dash, strokeDashoffset: long },
          { strokeDasharray: dash, strokeDashoffset: 0 }
        ],
        {
          duration: 260,
          delay,
          easing: EASE.move
        }
      );
      this.play(arrow, [{ markerEnd: "none" }, { markerEnd: "none" }], { duration: 210, delay });
    });
  }

  /** The page opens: the bars come in by date, their projects' lines with them, then the arrows and the flags. */
  private open(box: HTMLElement) {
    const seen = read(box);
    const wide = box.clientWidth;
    const bars = [...seen.bars].filter(([, bar]) => bar.x < wide && bar.x + bar.w > 0).sort(([, a], [, b]) => a.x - b.x);
    const jobs = bars.filter(([id]) => !id.startsWith("group "));
    const start = 200,
      gap = Math.min(60, 900 / Math.max(1, jobs.length)),
      ms = 460;
    jobs.forEach(([, { el, w }], i) => {
      const delay = start + i * gap;
      this.play(
        el,
        [
          { width: `${Math.min(22, w)}px`, opacity: 0 },
          { opacity: 1, offset: 0.12 },
          { width: `${w}px`, opacity: 1 }
        ],
        { duration: ms, delay, easing: EASE.out }
      );
      const label = el.querySelector(".gantt-bar-label");
      if (label) this.play(label, [{ opacity: 0 }, { opacity: 1 }], { duration: 200, delay: delay + ms * 0.45 });
    });
    for (const [id, { el }] of bars) {
      if (!id.startsWith("group ")) continue;
      const own = el.closest(".gantt-feature-group");
      const first = Math.max(
        0,
        jobs.findIndex(([, bar]) => own?.contains(bar.el))
      );
      this.play(el, [{ clipPath: "inset(-40px 100% -8px 0)" }, { clipPath: "inset(-40px -420px -8px 0)" }], {
        duration: 620,
        delay: start + first * gap - 40,
        easing: EASE.out
      });
    }
    const end = start + Math.max(0, jobs.length - 1) * gap + ms * 0.7;
    this.draw(seen, end - 120);
    let flag = 0;
    for (const marker of box.querySelectorAll<HTMLElement>(".gantt-marker")) {
      const x = marker.getBoundingClientRect().left - box.getBoundingClientRect().left;
      if (x < -200 || x > wide + 200) continue;
      const today = marker.classList.contains("is-today"),
        delay = today ? 160 : end - 60 + flag++ * 30;
      const line = marker.querySelector(".gantt-marker-line"),
        pill = marker.querySelector(".gantt-marker-pill");
      if (line)
        this.play(line, [{ clipPath: "inset(0 -4px 100% -4px)" }, { clipPath: "inset(0 -4px 0% -4px)" }], {
          duration: today ? 520 : 320,
          delay,
          easing: EASE.out
        });
      if (pill) this.play(pill, [{ opacity: 0 }, { opacity: 1 }], { duration: 200, delay, easing: EASE.out });
    }
  }

  render() {
    return null;
  }
}

/** Stands inside the chart, in the new look only. */
export function GanttMoves(props: Omit<Props, "box">) {
  return <Moves box={useGantt().ref} {...props} />;
}
