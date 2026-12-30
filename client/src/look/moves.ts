/**
 * Going from where something was to where it now is (docs/plans/animations/PLAN.md). The page is always already in its new
 * state: a movement is laid on top of it, so a click lands, nothing waits, and with less motion everything simply is there.
 * A new movement is added to the one still running, so nothing jumps when somebody is quicker than it.
 */
import { useEffect, useLayoutEffect, useRef, type RefObject } from "react";
import { EASE, play, springAt, still } from "./motion";
import { lookOn } from "./switch";

/** Milliseconds, the times of the plan. */
export const MS = {
  settle: 360,
  room: 300,
  land: 420,
  rows: 380,
  rowGap: 14,
  zoom: 520,
  notice: 260,
  month: 420,
  fill: 760,
  out: 220,
  point: 180,
  rise: 420,
  along: 420
} as const;

/** In the new look, with motion wanted, in a browser that can. */
export const moving = () => lookOn() && typeof Element !== "undefined" && typeof Element.prototype.animate === "function" && !still();

const springs = new Map<number, string>();
/** A spring that has come to rest at the end of its time. 1 does not swing; .7 goes about 5 % past. */
export function spring(damping: number): string {
  const made = springs.get(damping);
  if (made) return made;
  const steps = 40;
  const at = (i: number) => (i === steps ? "1" : springAt(damping, 6.2 / damping, i / steps).toFixed(4));
  const can = typeof CSS !== "undefined" && CSS.supports?.("transition-timing-function", "linear(0, 1)");
  const easing = can ? `linear(${Array.from({ length: steps + 1 }, (_, i) => at(i)).join(",")})` : EASE.pop;
  springs.set(damping, easing);
  return easing;
}

type Spot = { x: number; y: number };
/** Where something stands in the layout, whatever is moving it at the moment. */
export function spot(el: HTMLElement): Spot {
  let x = 0,
    y = 0;
  for (let n: Element | null = el; n instanceof HTMLElement; n = n.offsetParent) {
    x += n.offsetLeft;
    y += n.offsetTop;
  }
  // a card pushed aside by the one being carried stands where that puts it
  if (el.style.transform && el.style.transform !== "none") {
    const own = new DOMMatrixReadOnly(el.style.transform);
    x += own.m41;
    y += own.m42;
  }
  return { x, y };
}

/** From an offset to its own place, on top of whatever is still moving it. */
export function glide(el: Element, x: number, y: number, options: KeyframeAnimationOptions) {
  return play(el, [{ transform: `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)` }, { transform: "translate(0,0)" }], {
    composite: "add",
    fill: "backwards",
    ...options
  });
}

export type GliderOptions = {
  /** What moves, inside the box. */
  items: string;
  /** Who it is, whatever element draws it. */
  name: (el: HTMLElement) => string | undefined;
  ms: number;
  ease: string;
  /** Each a little after the one above it. */
  gap?: number;
  /** What was not there before fades in. */
  enter?: boolean;
  /** Goes to its place some other way: a card in the hand. */
  skip?: (el: HTMLElement) => boolean;
};

/** Remembers where everything in a box stands, and lets what changed places glide there. */
export function glider(box: () => HTMLElement | null, { items, name, ms, ease, gap = 0, enter = false, skip }: GliderOptions) {
  let last = new Map<string, Spot>();
  let asked = false;
  const look = (move: boolean) => {
    const stop = box();
    const now = new Map<string, Spot>();
    const known = last.size > 0;
    let turn = 0;
    if (stop) {
      const from = spot(stop);
      const top = stop.getBoundingClientRect().top;
      const seen = (y: number) => top + y > -120 && top + y < window.innerHeight + 40;
      for (const el of stop.querySelectorAll<HTMLElement>(items)) {
        const id = name(el);
        if (id === undefined) continue;
        const at = spot(el);
        at.x -= from.x;
        at.y -= from.y;
        now.set(id, at);
        if (!move || !known) continue;
        const was = last.get(id);
        if (skip?.(el) || !((was && seen(was.y)) || seen(at.y))) continue;
        const delay = Math.min(turn, 14) * gap;
        if (!was) {
          if (enter) play(el, [{ opacity: 0 }, {}], { duration: ms / 2, delay: delay + ms / 3, easing: EASE.out, fill: "backwards" });
          continue;
        }
        // from far off the screen it only comes from its edge
        const far = window.innerHeight;
        const x = was.x - at.x,
          y = Math.max(-far, Math.min(far, was.y - at.y));
        if (Math.abs(x) + Math.abs(y) < 1.5) continue;
        turn += 1;
        stop.dataset.moved = ""; // the way a sheet lets things come in is over: an element put elsewhere would start it again
        glide(el, x, y, { duration: ms, delay, easing: ease });
      }
    }
    last = now;
  };
  return {
    /** Something may have changed places: looks once, after React is done and before the next picture. */
    soon() {
      if (asked || !moving()) return;
      asked = true;
      queueMicrotask(() => {
        asked = false;
        look(true);
      });
    },
    /** Takes the places as they are: the window got another size, nobody moved anything. */
    hold: () => moving() && look(false)
  };
}
export type Glider = ReturnType<typeof glider>;

/** A glider for as long as its box is on the page. Whoever draws the things says `soon()` when it has drawn them again. */
export function useGlider(box: RefObject<HTMLElement | null>, options: GliderOptions): Glider {
  const made = useRef<Glider | null>(null);
  made.current ??= glider(() => box.current, options);
  const own = made.current;
  useEffect(() => {
    const el = box.current;
    if (!el || !moving() || typeof ResizeObserver === "undefined") return undefined;
    const watch = new ResizeObserver(() => own.hold());
    watch.observe(el);
    return () => watch.disconnect();
  }, [box, own]);
  return own;
}

/** What stands at its first frame until enough of it is in view. The recorder of the plan's videos knows it by this name. */
export const WAITING = "rc-waiting";
/**
 * Plays something once, when somebody gets to see it: it is set to its first frame as its edge comes in and goes once `share` of
 * it is in view. What nobody has reached yet stands there finished, so a print, a search or a screen reader never meets it empty.
 */
export function onSight(el: Element, start: () => Animation[], share = 0.35): () => void {
  if (typeof IntersectionObserver === "undefined") return () => undefined;
  let held: Animation[] | null = null;
  const hold = () => {
    held ??= start();
    for (const one of held) {
      one.id = WAITING;
      one.pause();
    }
  };
  const drop = () => {
    for (const one of held ?? []) one.cancel();
    held = null;
  };
  const watch = new IntersectionObserver(
    (all) => {
      const now = all[all.length - 1];
      if (!now.isIntersecting) return drop();
      if (!held) hold();
      if (now.intersectionRatio < share && now.intersectionRect.height < window.innerHeight / 2) return;
      watch.disconnect();
      for (const one of held ?? []) {
        one.id = "";
        one.play();
      }
      held = null;
    },
    { threshold: [0, share] }
  );
  watch.observe(el);
  const at = el.getBoundingClientRect();
  if (at.bottom > 0 && at.top < window.innerHeight) hold();
  return () => {
    watch.disconnect();
    drop();
  };
}

/** Counts a number up in the text it already stands in ("62" or "62%"), and stops at once if the page writes something else there. */
export function countUp(text: Text, ms: number, delay: number) {
  const end = text.data;
  const [, digits, unit] = /^(\d+)(\D*)$/.exec(end) ?? [];
  const to = Number(digits);
  if (!to) return;
  const t0 = performance.now() + delay;
  let mine = `0${unit}`;
  text.data = mine;
  const tick = () => {
    if (text.data !== mine) return;
    const t = text.isConnected ? Math.min(1, Math.max(0, (performance.now() - t0) / ms)) : 1;
    mine = t < 1 ? `${Math.round(to * (1 - (1 - t) ** 3))}${unit}` : end;
    text.data = mine;
    if (t < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

/** How far a movement holds something above or below its place right now. */
export const lifted = (el: Element | null) =>
  el && moving() && el.getAnimations().length > 0 ? new DOMMatrixReadOnly(getComputedStyle(el).transform).m42 : 0;

/** A line that comes and goes above the page (the one with Undo): what stands under it glides down and back up instead of jumping. */
export function useMakesRoom(line: RefObject<HTMLElement | null>, says: string) {
  const tall = useRef<number | null>(null);
  useLayoutEffect(() => {
    const el = line.current,
      next = el?.nextElementSibling;
    if (!el || !(next instanceof HTMLElement) || !moving()) return;
    const now = next.offsetTop - el.offsetTop;
    const by = tall.current === null ? 0 : tall.current - now;
    tall.current = now;
    if (Math.abs(by) < 1.5) return;
    for (let one: Element | null = next; one; one = one.nextElementSibling) glide(one, 0, by, { duration: MS.notice, easing: EASE.out });
  }, [line, says]);
}
