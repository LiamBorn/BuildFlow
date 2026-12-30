/**
 * How a black bar pops out of the window's edge and tucks itself back in, leaving a small tab: Recastable's numbers, once, for
 * the pill at the right (Pill.tsx) and the bar at the left (Rail.tsx).
 */
import { springAt } from "./motion";

export type Spring = [damping: number, omega: number];
export const OPEN_W: Spring = [0.7, 16];
export const OPEN_H: Spring = [0.46, 9.6];
/** The page's corners, and the curves where a bar joins the edge. */
export const R = 20;
/** How tall a bar is when it starts to come out. */
export const SHUT = 30;
/** The tab it leaves: 30 px out of the edge, 64 px tall. */
export const TAB_B = 30;
export const TAB_H = 64;

export const seg = (t: number, a: number, b: number) => Math.min(1, Math.max(0, (t - a) / (b - a)));
/** cubic-bezier(.4,0,.2,1) */
export function std(p: number) {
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
/** The bump from y0 to y1, B px out of the edge at x, joined to it by inside curves. */
export function bump(x: number, B: number, y0: number, y1: number) {
  if (B < 0.25 || y1 - y0 < 1) return "";
  const r = Math.min(R, B * 0.34, (y1 - y0) / 2);
  const f = Math.min(R, B * 0.37);
  return `M${x + 2} ${y0 - f}H${x}A${f} ${f} 0 0 1 ${x - f} ${y0}H${x - B + r}A${r} ${r} 0 0 0 ${x - B} ${y0 + r}V${y1 - r}A${r} ${r} 0 0 0 ${x - B + r} ${y1}H${x - f}A${f} ${f} 0 0 1 ${x} ${y1 + f}H${x + 2}Z`;
}

export type Tuck = { h: number; w: number; shown: number; tab: number; moving: boolean };
/**
 * Where tucking in (hidden 1) or popping out (0) has got to, t seconds after the press, from `was`. In: the names fade, the height
 * draws in to the tab's, then the width. Out: the width springs first, then the height, a little past their size.
 */
export function tuckAt(hidden: number, was: number, t: number): Tuck {
  if (t > 1.6) return { h: hidden, w: hidden, shown: 1 - hidden, tab: hidden, moving: false };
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
