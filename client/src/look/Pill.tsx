/**
 * The black pill that grows out of the page's right edge and turns between a section's pages: Schedule, Month, Kanban, Gantt;
 * Projects and Crews; Field Updates and DelayIQs.
 * Recastable's SkillPill, drawn the same way: one path joined to the frame by inside curves, a lens that stays put while the
 * names travel through it, and the same three springs. The wheel anywhere over the black turns it one page a notch, round and
 * round, and then waits 250 ms so a flick doesn't skip past; beside the pill the wheel scrolls the page, as always. In a
 * section of two the other page stands both over and under the lens (its second is a drawing only), so it goes round as well.
 */
import { useEffect, useRef, type KeyboardEvent, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { springAt, still } from "./motion";

const PITCH = 80;
const LENS = 50;
const DISC = 30;
const MID = 1.2;
const BULGE = 70;
const R = 20;
const HIDE_ROW = 20;
const UP = PITCH + DISC / 2 + 34 + HIDE_ROW;
const DOWN = PITCH + DISC / 2 + 60;
const SHUT = 30;
const ABOVE = 22;
const TAB_B = 30;
const TAB_H = 64;
/** The pause after a step of the wheel. */
const WHEEL_PAUSE_MS = 250;
const SCROLL: Spring = [0.84, 10.8];
const OPEN_W: Spring = [0.7, 16];
const OPEN_H: Spring = [0.46, 9.6];
type Spring = [damping: number, omega: number];

const seg = (t: number, a: number, b: number) => Math.min(1, Math.max(0, (t - a) / (b - a)));
const smooth = (p: number) => p * p * (3 - 2 * p);
/** cubic-bezier(.4,0,.2,1) */
function std(p: number) {
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 24; i += 1) {
    const m = (lo + hi) / 2;
    const x = 3 * (1 - m) * (1 - m) * m * 0.4 + 3 * (1 - m) * m * m * 0.2 + m ** 3;
    if (x < p) lo = m;
    else hi = m;
  }
  const m = (lo + hi) / 2;
  return 3 * (1 - m) * m * m + m ** 3;
}
const mix = (a: number[], b: number[], p: number) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * p)).join(" ")})`;
const ON = [255, 255, 255];
const OFF = [161, 161, 170];
const HOVER = [228, 228, 231];

/** The bump from y0 to y1, B px out of the edge at x, joined to it by inside curves. */
function bump(x: number, B: number, y0: number, y1: number) {
  if (B < 0.25 || y1 - y0 < 1) return "";
  const r = Math.min(R, B * 0.34, (y1 - y0) / 2);
  const f = Math.min(R, B * 0.37);
  return `M${x + 2} ${y0 - f}H${x}A${f} ${f} 0 0 1 ${x - f} ${y0}H${x - B + r}A${r} ${r} 0 0 0 ${x - B} ${y0 + r}V${y1 - r}A${r} ${r} 0 0 0 ${x - B + r} ${y1}H${x - f}A${f} ${f} 0 0 1 ${x} ${y1 + f}H${x + 2}Z`;
}
function spring(x: number, v: number, goal: number, [damping, omega]: Spring, dt: number): [number, number] {
  for (let left = dt; left > 0; left -= 1 / 240) {
    const s = Math.min(1 / 240, left);
    v += (-omega * omega * (x - goal) - 2 * damping * omega * v) * s;
    x += v * s;
  }
  return [x, v];
}

export type PillItem = { id: string; label: string; icon: ReactNode; sky: string; count?: number };
export type PillState = "open" | "tab" | "none";
const KEPT = "buildflow.look.pill";

/** Everything that moves is drawn outside React, one frame at a time. */
function drive(el: HTMLElement, count: number, onState: (state: PillState) => void, onTurn: (index: number) => void) {
  const q = <T extends Element>(s: string) => el.querySelector(s) as T;
  const shape = q<SVGPathElement>("path");
  const box = q<HTMLElement>(".rc-pill-box");
  const hit = q<HTMLElement>(".rc-pill-hit");
  const content = q<HTMLElement>(".rc-pill-content");
  const lens = q<HTMLElement>(".rc-pill-lens");
  const hide = q<HTMLElement>(".rc-pill-hide");
  const tab = q<HTMLElement>(".rc-pill-tab");
  // the pages, and after them the second drawings a section of two has
  const ones = [...el.querySelectorAll<HTMLElement>(".rc-pill-one")];
  const discs = ones.map((b) => b.children[0] as HTMLElement);
  const names = ones.map((b) => b.children[1] as HTMLElement);
  let frame: number | null = null;
  let last = 0;
  let hovered: number | null = null;
  let edge = window.innerWidth;
  let wantY = window.innerHeight * 0.54;
  let [pos, vel, goal, now] = [0, 0, 0, 0];
  /** Which way the next turn goes (1 down the list, -1 up); 0 is the short way round. */
  let way = 0;
  let turnedAt = -1e9;
  let to = 0;
  let from = [0, 0];
  let since = -1e4;
  let [y, yVel, open, wide] = [0, 0, 0, 0];
  let started = false;
  const kept = () => {
    try {
      return window.localStorage.getItem(KEPT) === "hidden" ? 1 : 0;
    } catch {
      return 0;
    }
  };
  let hidden = kept();
  let was = hidden;
  let tuckedAt = -1e9;
  const round = (i: number) => ((i % count) + count) % count;
  const goalOf = (i: number) => {
    const d = round(i - goal);
    return goal + (way < 0 || (way === 0 && d > count / 2) ? d - count : d);
  };
  /** How far from the lens one stands, in steps: a page always the short way, its second drawing on the other side. */
  const away = (k: number) => {
    const d = round(k - pos + count / 2) - count / 2;
    return k < count ? d : d < 0 ? d + count : d - count;
  };
  const tell = () => onState(!to ? "none" : hidden ? "tab" : "open");
  function tuckNow(time: number) {
    const t = (time - tuckedAt) / 1000;
    if (still() || t > 1.6) return { h: hidden, w: hidden, shown: 1 - hidden, tab: hidden, moving: false };
    if (hidden)
      return {
        h: was + (1 - was) * std(seg(t, 0, 0.26)),
        w: was + (1 - was) * std(seg(t, 0.08, 0.32)),
        shown: 1 - seg(t, 0, 0.12),
        tab: seg(t, 0.22, 0.36),
        moving: true
      };
    const h = was * (1 - springAt(...OPEN_H, t));
    return {
      h,
      w: was * (1 - springAt(...OPEN_W, t)),
      shown: Math.min(1, Math.max(0, (1 - h - 0.45) / 0.4)),
      tab: 1 - seg(t, 0, 0.09),
      moving: true
    };
  }
  function draw() {
    frame = null;
    const time = performance.now();
    const dt = Math.min(0.05, Math.max(0, (time - last) / 1000));
    const quiet = still();
    last = time;
    let moving = false;
    if (quiet) [pos, vel] = [goal, 0];
    else {
      [pos, vel] = spring(pos, vel, goal, SCROLL, dt);
      if (Math.abs(pos - goal) < 0.0005 && Math.abs(vel) < 0.005) [pos, vel] = [goal, 0];
      else moving = true;
    }
    const want = Math.max(UP + 12, Math.min(wantY, window.innerHeight - DOWN - 12));
    if (quiet || !started || Math.abs(want - y) > 600) [y, yVel] = [want, 0];
    else {
      [y, yVel] = spring(y, yVel, want, [1, 14], dt);
      if (Math.abs(y - want) < 0.2 && Math.abs(yVel) < 1) [y, yVel] = [want, 0];
      else moving = true;
    }
    started = true;
    const t = (time - since) / 1000;
    if (quiet) open = wide = to;
    else if (to) {
      open = from[0] + (1 - from[0]) * springAt(...OPEN_H, t);
      wide = from[1] + (1 - from[1]) * springAt(...OPEN_W, t);
      if (t < 1.6) moving = true;
      else open = wide = 1;
    } else {
      open = from[0] * (1 - std(seg(t, 0, 0.2)));
      wide = from[1] * (1 - std(seg(t, 0.06, 0.27)));
      if (t < 0.27) moving = true;
      else open = wide = 0;
    }
    const tk = tuckNow(time);
    if (tk.moving) moving = true;
    const B = (BULGE + (TAB_B - BULGE) * tk.w) * Math.max(0, wide);
    const out = SHUT + (UP + DOWN - SHUT) * Math.max(0, open);
    const tall = out + (TAB_H - out) * tk.h;
    const middle = (y + (DOWN - UP) / 2) * (1 - tk.h) + y * tk.h;
    const y0 = middle - tall / 2;
    const y1 = middle + tall / 2;
    shape.setAttribute("d", bump(edge, B, y0, y1));
    const gone = B < 0.25 || open <= 0.001;
    box.style.clipPath = gone
      ? "inset(100%)"
      : `inset(${y0}px ${window.innerWidth - edge}px ${window.innerHeight - y1}px ${edge - B}px round ${Math.min(R, B / 2, tall / 2)}px)`;
    box.style.opacity = String(seg(open, 0.45, 0.85));
    box.style.visibility = gone && !to ? "hidden" : "visible";
    const px = edge - BULGE / 2;
    const live = to === 1 && !hidden;
    hit.style.transform = `translate(${edge - B}px, ${y0}px)`;
    hit.style.width = `${B}px`;
    hit.style.height = `${tall}px`;
    hit.style.pointerEvents = live && open > 0.5 ? "auto" : "none";
    lens.style.transform = `translate(${px - LENS / 2}px, ${y - LENS / 2}px)`;
    content.style.opacity = String(tk.shown);
    hide.style.transform = `translate(${px - 12}px, ${y - UP + HIDE_ROW - 12}px)`;
    hide.style.pointerEvents = live && tk.shown > 0.5 ? "auto" : "none";
    tab.style.transform = `translate(${edge - TAB_B}px, ${y - TAB_H / 2}px)`;
    tab.style.opacity = String(tk.tab);
    tab.style.pointerEvents = to === 1 && hidden ? "auto" : "none";
    ones.forEach((b, i) => {
      const d = away(i);
      const far = Math.abs(d);
      const near = Math.max(0, 1 - far);
      const s = 1 + (MID - 1) * near;
      const alpha = 1 - smooth(seg(far, 1, 1.5));
      const over = hovered === i ? Math.min(1, far) : 0;
      b.style.transform = `translate(${px - BULGE / 2}px, ${y + d * PITCH - ABOVE}px)`;
      b.style.pointerEvents = alpha > 0.5 && live ? "auto" : "none";
      discs[i].style.transform = `scale(${s / MID})`;
      discs[i].style.opacity = String(alpha);
      names[i].style.opacity = String(alpha);
      names[i].style.transform = `translateY(${(DISC / 2) * s}px)`;
      names[i].style.fontWeight = String(Math.round(500 + 200 * near));
      names[i].style.color = over ? mix(OFF, HOVER, over) : mix(OFF, ON, near);
    });
    if (moving) frame = requestAnimationFrame(draw);
  }
  function kick() {
    if (frame !== null) return;
    last = performance.now();
    frame = requestAnimationFrame(draw);
  }
  ones.forEach((b, i) => {
    b.addEventListener("pointerenter", () => {
      hovered = i;
      kick();
    });
    b.addEventListener("pointerleave", () => {
      hovered = null;
      kick();
    });
    // the one you point at comes to the lens from where it stands
    b.addEventListener("click", () => turn(Math.sign(away(i)), i % count));
  });
  /** Turns the list to a page, at once, and opens it; focus inside the pill goes along. */
  function turn(by: number, index: number) {
    if (index === now) return;
    way = by;
    const inside = el.contains(document.activeElement);
    aim(index);
    if (inside) ones[index].focus({ preventScroll: true });
    kick();
    onTurn(index);
  }
  function aim(index: number) {
    goal = goalOf(index);
    now = index;
    way = 0;
  }
  const onWheel = (event: WheelEvent) => {
    // a pinch zooms the window, here as anywhere
    if (event.ctrlKey || Math.abs(event.deltaY) < 1 || !to || hidden) return;
    event.preventDefault();
    // by the event's own clock: a flick made while a page was still opening doesn't turn on afterwards
    if (event.timeStamp - turnedAt < WHEEL_PAUSE_MS) return;
    turnedAt = event.timeStamp;
    const by = event.deltaY > 0 ? 1 : -1;
    turn(by, round(now + by));
  };
  box.addEventListener("wheel", onWheel, { passive: false });
  const tuck = (want: number) => {
    was = tuckNow(performance.now()).h;
    hidden = want;
    tuckedAt = performance.now();
    try {
      window.localStorage.setItem(KEPT, want ? "hidden" : "shown");
    } catch {
      /* only for now */
    }
    tell();
    kick();
  };
  hide.addEventListener("click", () => tuck(1));
  tab.addEventListener("click", () => tuck(0));
  return {
    /** which one is in the lens, or null: the pill slides back into the edge */
    show(index: number | null) {
      const want = index === null ? 0 : 1;
      if (index !== null && index !== now) {
        aim(index);
        // the first time it opens it opens on the right page, rather than turning to it
        if (!to) [pos, vel] = [goal, 0];
      }
      if (want !== to) {
        // hidden or shown on another section's pill in the meantime
        if (want) hidden = was = kept();
        from = [open, wide];
        to = want;
        since = performance.now();
      }
      el.inert = !want;
      tell();
      kick();
    },
    /** one page on (1) or back (-1) */
    step: (by: number) => turn(by, round(now + by)),
    place(nextEdge: number, nextY: number) {
      edge = nextEdge;
      wantY = nextY;
      kick();
    },
    stop() {
      if (frame !== null) cancelAnimationFrame(frame);
      box.removeEventListener("wheel", onWheel);
    }
  };
}

export function Pill({
  name,
  items,
  current,
  onPick,
  edge,
  onState
}: {
  /** The section it belongs to: "Schedule". */
  name: string;
  items: PillItem[];
  current: string | null;
  onPick: (id: string) => void;
  edge: number;
  onState: (state: PillState) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const engine = useRef<ReturnType<typeof drive> | null>(null);
  const pick = useRef((_index: number) => {});
  useEffect(() => {
    pick.current = (i) => onPick(items[i].id);
  });
  useEffect(() => {
    const run = drive(ref.current!, items.length, onState, (i) => pick.current(i));
    engine.current = run;
    return () => run.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- one engine for the pill's life
  }, []);
  const index = current === null ? -1 : items.findIndex((item) => item.id === current);
  // the page in the lens gives the pill its colour, and it keeps it while it slides away
  const sky = useRef(items[0].sky);
  if (index >= 0) sky.current = items[index].sky;
  useEffect(() => engine.current?.show(index < 0 ? null : index), [index]);
  useEffect(() => {
    const place = () => engine.current?.place(edge, window.innerHeight * 0.54);
    place();
    window.addEventListener("resize", place);
    return () => window.removeEventListener("resize", place);
  }, [edge]);
  // the arrows turn it one page at a time, round and round, as they do in any set of radio buttons
  const turn = (event: KeyboardEvent<HTMLDivElement>) => {
    const by = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[event.key];
    if (!by || index < 0 || !(event.target as HTMLElement).closest(".rc-pill-one")) return;
    event.preventDefault();
    event.stopPropagation();
    engine.current?.step(by);
  };
  const face = (item: PillItem) => (
    <>
      <span className="rc-pill-disc" data-sky={item.sky}>
        {item.icon}
      </span>
      <span className="rc-pill-name">
        {item.label} {item.count !== undefined && <span className="rc-pill-count">{item.count}</span>}
      </span>
    </>
  );
  return (
    <div className="rc-pill" ref={ref} data-sky={sky.current} role="radiogroup" aria-label={`${name} pages`} onKeyDown={turn}>
      <svg className="rc-pill-shape" aria-hidden="true">
        <path d="" />
      </svg>
      <div className="rc-pill-box">
        {/* the wheel works anywhere over the black, not only on a page */}
        <span className="rc-pill-hit" aria-hidden="true" />
        <div className="rc-pill-content">
          <span className="rc-pill-lens" aria-hidden="true" />
          {items.map((item, i) => (
            <button
              key={item.id}
              type="button"
              className="rc-pill-one"
              role="radio"
              aria-checked={i === index}
              tabIndex={i === index ? 0 : -1}
            >
              {face(item)}
            </button>
          ))}
          {items.length === 2 &&
            items.map((item) => (
              <span key={item.id} className="rc-pill-one" aria-hidden="true">
                {face(item)}
              </span>
            ))}
          <button type="button" className="rc-pill-hide" aria-label={`Hide the ${name} pages`}>
            <ChevronRight size={16} />
          </button>
        </div>
        <button type="button" className="rc-pill-tab" aria-label={`Show the ${name} pages`}>
          <ChevronLeft size={16} />
          <span className="rc-pill-dot" />
        </button>
      </div>
    </div>
  );
}
