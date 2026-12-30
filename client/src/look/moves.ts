/**
 * Going from where something was to where it now is (docs/plans/animations/PLAN.md). The page is always already in its new
 * state: a movement is laid on top of it, so a click lands, nothing waits, and with less motion everything simply is there.
 * A new movement is added to the one still running, so nothing jumps when somebody is quicker than it.
 */
import { useEffect, useLayoutEffect, useRef, type RefObject } from "react";
import { EASE, springAt, still } from "./motion";
import { lookOn } from "./switch";

/** Milliseconds, the times of the plan. */
export const MS = { settle: 360, room: 300, land: 420, rows: 380, rowGap: 14, zoom: 520, notice: 260, month: 420, fill: 760 } as const;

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
function spot(el: HTMLElement): Spot {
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
  return el.animate([{ transform: `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)` }, { transform: "translate(0,0)" }], {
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
  /** Goes to its place some other way: a card in the hand. */
  skip?: (el: HTMLElement) => boolean;
};

/** Remembers where everything in a box stands, and lets what changed places glide there. */
export function glider(box: () => HTMLElement | null, { items, name, ms, ease, skip }: GliderOptions) {
  let last = new Map<string, Spot>();
  let asked = false;
  const look = (move: boolean) => {
    const stop = box();
    const now = new Map<string, Spot>();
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
        const was = move ? last.get(id) : undefined;
        if (!was || skip?.(el) || !(seen(was.y) || seen(at.y))) continue;
        if (Math.abs(was.x - at.x) + Math.abs(was.y - at.y) > 1.5) glide(el, was.x - at.x, was.y - at.y, { duration: ms, easing: ease });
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

/** What waits at its first frame until somebody can see it. The recorder of the plan's videos knows it by this name. */
const WAITING = "rc-waiting";
/** Sets movements up at their first frame and lets them go once `share` of the thing is in view. Gives back how to call it off. */
export function onSight(el: Element, start: () => Animation[], share = 0.35, go?: () => void): () => void {
  const held = start();
  if (held.length === 0 || typeof IntersectionObserver === "undefined") return () => undefined;
  for (const one of held) {
    one.id = WAITING;
    one.pause();
  }
  const watch = new IntersectionObserver(
    (all) => {
      if (!all.some((entry) => entry.isIntersecting)) return;
      watch.disconnect();
      for (const one of held) {
        one.id = "";
        one.play();
      }
      go?.();
    },
    { threshold: share }
  );
  watch.observe(el);
  return () => {
    watch.disconnect();
    for (const one of held) if (one.id === WAITING) one.cancel();
  };
}

/** Counts a number up in the text it already stands in, and stops at once if the page writes another number there. */
export function countUp(text: Text, ms: number, delay: number) {
  const end = text.data;
  const to = Number(end);
  if (!Number.isFinite(to) || to <= 0) return;
  let mine = "0";
  const t0 = performance.now() + delay;
  text.data = mine;
  const tick = () => {
    if (text.data !== mine) return;
    const t = Math.min(1, Math.max(0, (performance.now() - t0) / ms));
    mine = t < 1 ? String(Math.round(to * (1 - (1 - t) ** 3))) : end;
    text.data = mine;
    if (t < 1 && text.isConnected) requestAnimationFrame(tick);
    else if (!text.isConnected) text.data = end;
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
