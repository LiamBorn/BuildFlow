/**
 * The Gantt in the new look (docs/plans/animations/PLAN.md, 1, 2, 3 and 5): its bars come in by date when the page opens, stretch
 * to the new scale on a zoom, slide by a week on the arrows, and settle after a move, with the arrows between them bending along.
 * The jobs that wait for the moved one follow it link by link, each with how far it went and an outline where it was.
 * React has already put everything in its new place; this looks at the chart just before that and plays the difference.
 */
import { Component, type RefObject } from "react";
import { cssZoomOf, getOffset, getWidth, useGantt } from "../components/ui/gantt";
import { linkPath } from "../schedule/ganttLinks";
import { EASE, play, springAt } from "./motion";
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

/** A move that took linked jobs along: every job of it with where it was, the moved one first. */
export type Wave = { id: string; step: number; days: number; startAt: Date; endAt: Date }[];

type Props = {
  box: RefObject<HTMLElement | null>;
  /** The scale: another one stretches the bars. */
  scale: string;
  /** The week on show, when the chart shows one: another one slides. */
  week: string | null;
  /** The rows as they are drawn. The same jobs in other places settle; other jobs (a filter) are simply there. */
  rows: readonly { id: string }[];
  wave: Wave | null;
  /** Where dates stand on the chart. */
  place: (startAt: Date, endAt: Date) => { left: number; width: number };
};
type Was = { how: "stretch" | "slide" | "settle"; seen: Seen; placed: Map<string, string>; bends: Map<string, string> };
const jobsOf = (rows: Props["rows"]) =>
  rows
    .map((row) => row.id)
    .sort()
    .join();

/** Between the jobs that follow: the first after the drop, each after the one before it, and a breath before those one link further. */
const FIRST = 150;
const NEXT = 90;
const FURTHER = 130;
/** However long the chain, its last job is on its way by then. */
const LAST = 900;
/** How long an outline and a tag stay. */
const STAY = 1100;
function turnsOf(wave: Wave) {
  const turns = new Map<string, number>();
  let at = FIRST,
    step = 1;
  for (const one of wave) {
    if (one.step === 0) continue;
    if (one.step > step) at += FURTHER;
    step = one.step;
    turns.set(one.id, at);
    at += NEXT;
  }
  const last = Math.max(0, ...turns.values());
  if (last > LAST) for (const [id, delay] of turns) turns.set(id, (delay * LAST) / last);
  return turns;
}
const daysText = (days: number) => `${days > 0 ? "+" : "\u2212"}${Math.abs(days)} ${Math.abs(days) === 1 ? "day" : "days"}`;
/** Where the bars and rows are in the layout, whatever is still moving them. Nothing while one is in the hand: it is about to land. */
function layout(box: HTMLElement) {
  const at = new Map<string, string>();
  if (box.querySelector(".gantt-feature.is-dragging")) return at;
  for (const el of box.querySelectorAll<HTMLElement>(".gantt-feature"))
    at.set(el.dataset.featureId ?? "", [el.style.left, el.style.width, el.parentElement?.offsetTop].join());
  return at;
}

class Moves extends Component<Props> {
  private live: Animation[] = [];
  private extras: HTMLElement[] = [];
  private gone = false;

  private play(el: Element, frames: Keyframe[], options: KeyframeAnimationOptions) {
    const one = play(el, frames, { fill: "backwards", ...options });
    if (one) this.live.push(one);
  }
  private stop() {
    for (const one of this.live) one.cancel();
    for (const one of this.extras) one.remove();
    this.live = [];
    this.extras = [];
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
    return { how, seen, placed: layout(box), bends: new Map(how === "settle" ? [...seen.arrows].map(([id, el]) => [id, bend(el)]) : []) };
  }
  componentDidUpdate(before: Props, _: unknown, was: Was | null) {
    // the chart still fits its columns and finds its place in this same commit; after that, and before the next picture
    const wave = before.wave === this.props.wave ? null : this.props.wave;
    if (was) queueMicrotask(() => !this.gone && this.go(was, wave));
  }

  private go({ how, seen, placed, bends }: Was, wave: Wave | null) {
    const box = this.props.box.current;
    if (!box) return;
    // the server's copy of the move that is still playing: everything is where it was, so it plays on
    const same = placed.size > 0 && [...layout(box)].every(([id, at]) => (placed.get(id) ?? at) === at);
    if (how === "settle" && !wave && same) return;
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
    const turns = turnsOf(wave ?? []);
    const timeOf = (id: string, el: Element) => {
      // a project's line grows with the last of its jobs
      const own = id.startsWith("group ")
        ? [...(el.closest(".gantt-feature-group")?.querySelectorAll<HTMLElement>(".gantt-feature") ?? [])]
        : [];
      const delay = turns.get(id) ?? Math.max(-1, ...own.map((job) => turns.get(job.dataset.featureId ?? "") ?? -1));
      return delay < 0 ? time : { duration: MS.along, delay, easing: spring(0.75) };
    };
    for (const [id, bar] of now.bars) {
      const old = seen.bars.get(id);
      if (!old || Math.abs(old.x - bar.x) + Math.abs(old.w - bar.w) < 1.5) continue;
      this.play(
        bar.el,
        [
          { transform: `translateX(${(old.x - bar.x).toFixed(1)}px)`, width: `${old.w.toFixed(1)}px` },
          { transform: "none", width: `${bar.w.toFixed(1)}px` }
        ],
        timeOf(id, bar.el)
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
    if (wave) this.follow(now, wave, turns, bends);
    for (const [id, arrow] of now.arrows) {
      if (turns.has(arrow.dataset.from ?? "") || turns.has(arrow.dataset.to ?? "")) continue;
      const old = bends.get(id),
        next = bend(arrow);
      if (old && old !== next && shape(old) === shape(next)) this.play(arrow, [{ d: old }, { d: next }], time);
    }
  }

  /** What a wave adds: an outline where each job was, how far it went, and the arrows holding on to both of their bars. */
  private follow(now: Seen, wave: Wave, turns: Map<string, number>, bends: Was["bends"]) {
    const life = MS.along + STAY + 260;
    const leaves = 1 - 260 / life;
    for (const one of wave) {
      const row = now.rows.get(one.id)?.el,
        bar = row?.querySelector<HTMLElement>(".gantt-feature");
      if (!row || !bar) continue;
      const time = { duration: life, delay: turns.get(one.id) ?? 0, fill: "both" } as const;
      const was = document.createElement("div");
      was.className = "rc-was";
      was.ariaHidden = "true";
      const { left, width } = this.props.place(one.startAt, one.endAt);
      Object.assign(was.style, { left: `${Math.round(left)}px`, width: `${Math.round(width)}px` });
      const tag = document.createElement("div");
      tag.className = "rc-along";
      tag.ariaHidden = "true"; // the notice says it in words
      tag.textContent = daysText(one.days);
      row.append(was);
      bar.append(tag);
      this.extras.push(was, tag);
      this.play(was, [{ opacity: 0 }, { opacity: 0.75, offset: 160 / life }, { opacity: 0.75, offset: leaves }, { opacity: 0 }], time);
      this.play(
        tag,
        [
          { opacity: 0, scale: 0.6, translate: "-50% 6px", easing: spring(0.65) },
          { opacity: 1, scale: 1, translate: "-50% 0", offset: 300 / life },
          { opacity: 1, scale: 1, translate: "-50% 0", offset: leaves },
          { opacity: 0, scale: 1, translate: "-50% 0" }
        ],
        time
      );
    }
    const all = Math.max(...turns.values()) + MS.along;
    const come = (damping: number, t: number) => (t >= 1 ? 1 : springAt(damping, 6.2 / damping, t));
    for (const [id, arrow] of now.arrows) {
      const from = turns.get(arrow.dataset.from ?? ""),
        to = turns.get(arrow.dataset.to ?? "");
      const old = bends.get(id)?.match(/-?[\d.]+/g),
        next = bend(arrow).match(/-?[\d.]+/g);
      if ((from === undefined && to === undefined) || !old || !next) continue;
      // a path begins at one bar and ends at the other; what lies between follows from those two
      const ends = (numbers: string[]) => [numbers[0], numbers[1], numbers.at(-1), numbers.at(-2)].map(Number);
      const [x0, y0, x1, y1] = ends(old),
        [X0, Y0, X1, Y1] = ends(next);
      const frames = Math.ceil(all / 24);
      this.play(
        arrow,
        Array.from({ length: frames + 1 }, (_, i) => {
          const t = (i / frames) * all;
          const rest = come(0.86, t / MS.settle);
          const along = (delay: number | undefined) => (delay === undefined ? rest : come(0.75, (t - delay) / MS.along));
          const mix = (a: number, b: number, p: number) => a + (b - a) * p;
          const path = linkPath({ x: mix(x0, X0, along(from)), y: mix(y0, Y0, rest) }, { x: mix(x1, X1, along(to)), y: mix(y1, Y1, rest) });
          return { d: `path("${path}")` };
        }),
        { duration: all, easing: "linear" }
      );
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
export function GanttMoves(props: Omit<Props, "box" | "place">) {
  const gantt = useGantt();
  return (
    <Moves
      box={gantt.ref}
      place={(startAt, endAt) => ({ left: getOffset(startAt, gantt), width: getWidth(startAt, endAt, gantt) })}
      {...props}
    />
  );
}
