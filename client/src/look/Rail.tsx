/**
 * The bar at the left pops in and out of its edge the way the pill at the right does (tuck.ts). Tucked in, it leaves the same small
 * tab, level with the pill's; the tab brings it back, and it springs out of the edge once when the program opens.
 * The bar itself is BuildFlow's own Sidebar, or the wide one with names, which hides and shows as before. This draws the black
 * while it moves, and lets the page glide to its new middle instead of jumping there. One thing the pill hasn't got: the
 * bar is as tall as the window, which cuts off the bounce of its height, so that bounce shows in its width.
 */
import { useEffect, useLayoutEffect, useRef } from "react";
import { still } from "./motion";
import { lensY } from "./Pill";
import { bump, R, seg, SHUT, TAB_B, TAB_H, tuckAt } from "./tuck";

/** The black that stays along the window's edge. */
const EDGE = 8;
/** How far the bar reaches past the window's top and bottom, so its own round corners stay out of sight. */
const OVER = 60;
const IN_S = 0.36;
const OUT_S = 1.1;
const SHOW = ".hs-rail-show";
const HIDE = '.sidebar [aria-label="Hide the sidebar"], .lbl-side [aria-label="Hide the sidebar"]';

/** The bar and what stands on it: your own picture at its foot is a piece of its own. */
const bar = () => [...document.querySelectorAll<HTMLElement>(".hs-rail, .lbl-side, .reports-account-menu")];
const reach = (on: boolean) => {
  for (const el of bar()) el.style.pointerEvents = on ? "" : "none";
};
const free = () => reach(true);
/** Where the words of the page begin. */
function wordsAt() {
  const page = [...document.querySelectorAll<HTMLElement>(".bfm-page > *")].at(-1);
  return page ? page.getBoundingClientRect().left + (parseFloat(getComputedStyle(page).paddingLeft) || 0) : 0;
}
/** What glides along, and how far each one goes when the page's left edge moves by `gap`. */
const riders = (words: number, gap: number): Array<[HTMLElement, number]> =>
  (
    [
      [".bfm-page", words],
      [".rc-sky > *", gap / 2],
      [".rc-top-row", gap]
    ] as const
  ).flatMap(([which, by]) => [...document.querySelectorAll<HTMLElement>(which)].map((el): [HTMLElement, number] => [el, by]));

function drive(shell: HTMLElement, path: SVGPathElement) {
  let hidden: boolean | null = null;
  let opening = false;
  let held = false;
  let was = 0;
  let since = -1e9;
  let fresh = false;
  let frame: number | null = null;
  let full = 72;
  let words = 0;

  const shape = (B: number, y0: number, y1: number) => {
    const tall = window.innerHeight;
    const x = EDGE - B;
    // over the window's edge its own corners are gone, and the page's round corners stand beside it
    const top = R * seg(-y0, R, 2 * R);
    const foot = R * seg(y1 - tall, R, 2 * R);
    path.setAttribute(
      "d",
      bump(EDGE, B, y0, y1) +
        (top > 0.5 ? `M${x} 0H${x - top}A${top} ${top} 0 0 1 ${x} ${top}Z` : "") +
        (foot > 0.5 ? `M${x} ${tall}H${x - foot}A${foot} ${foot} 0 0 0 ${x} ${tall - foot}Z` : "")
    );
  };
  /** Its buttons work as soon as they can be seen. It came out under the mouse that pressed its tab, though: its menus wait until
   * that mouse moves. */
  function seen() {
    if (!held) return;
    held = false;
    if (opening || !window.matchMedia("(hover: hover)").matches) free();
    else window.addEventListener("pointermove", free, { once: true });
  }
  /** Nothing moves: the bar is the Sidebar's own black, or the tab is all there is. */
  function rest() {
    if (frame !== null) cancelAnimationFrame(frame);
    frame = null;
    delete shell.dataset.rcRail;
    for (const [el] of riders(0, 0)) el.style.translate = "";
    for (const el of bar()) el.style.clipPath = el.style.opacity = "";
    const y = lensY(window.innerHeight);
    shell.style.setProperty("--rc-tab-y", `${y}px`);
    if (hidden) shape(TAB_B, y - TAB_H / 2, y + TAB_H / 2);
    else path.setAttribute("d", "");
    if (!hidden) seen();
  }
  function draw() {
    const t = (performance.now() - since) / 1000;
    if (still() || t > (hidden ? IN_S : OUT_S)) return rest();
    const k = tuckAt(hidden ? 1 : 0, was, t);
    const gap = full - EDGE;
    const tall = window.innerHeight;
    const y = lensY(tall);
    // out of nothing when the program opens, out of its tab after that
    const [b, h] = opening ? [0, SHUT] : [TAB_B, TAB_H];
    const B = gap + (b - gap) * k.w + Math.max(0, -k.h) * 28;
    const height = tall + 2 * OVER + (h - tall - 2 * OVER) * k.h;
    const middle = tall / 2 + (y - tall / 2) * k.h;
    const y0 = middle - height / 2;
    const y1 = middle + height / 2;
    shape(B, y0, y1);
    for (const el of bar()) {
      // your picture stands at the foot of the bar: it shows once the black is under it
      const foot = el.matches(".reports-account-menu");
      if (!foot) el.style.clipPath = `inset(${Math.max(0, y0)}px ${gap - B}px ${Math.max(0, tall - y1)}px 0)`;
      el.style.opacity = String(foot ? Math.min(k.shown, seg(y1, tall, tall + OVER / 2)) : k.shown);
    }
    if (!hidden && k.shown === 1) seen();
    if (!opening)
      for (const [el, by] of riders(words, gap)) {
        // the page is laid out where it ends up; the sky and its buttons are still at the edge while the bar comes out
        const left = el.matches(".bfm-page") && !hidden ? k.w : 1 - k.w;
        el.style.translate = `${by * left}px`;
      }
    else for (const [el, by] of riders(0, gap)) el.style.translate = `${by}px`;
    frame = requestAnimationFrame(tick);
  }
  /** The page lays itself out anew in the first picture, which takes a moment on a full page: the movement starts after it. */
  function tick() {
    if (fresh) since = performance.now();
    fresh = false;
    draw();
  }
  return {
    /** `before` is where the words stood when the arrow was pressed; without it (⌘\) the page is laid out once more to find out. */
    go(want: boolean, before: number | null) {
      if (want === hidden) return;
      const first = hidden === null;
      // turned round half way, it goes on from where it stands
      was = first ? 1 : tuckAt(hidden ? 1 : 0, was, (performance.now() - since) / 1000).h;
      opening = first;
      hidden = want;
      if (frame !== null) cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", free);
      held = !want;
      reach(false);
      if (still() || (first && want) || window.matchMedia("(max-width: 767px)").matches) return rest();
      full = parseFloat(getComputedStyle(shell).getPropertyValue("--rc-rail-full")) || full;
      if (!first && before === null) {
        shell.classList.toggle("sidebar-collapsed", !want);
        before = wordsAt();
        shell.classList.toggle("sidebar-collapsed", want);
      }
      shell.dataset.rcRail = want ? "in" : "out";
      words = before === null ? 0 : before - wordsAt();
      since = performance.now();
      fresh = true;
      draw();
    },
    /** the window changed its size */
    settle: () => hidden !== null && rest(),
    stop() {
      hidden = null;
      if (frame !== null) cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", free);
    }
  };
}

export function RailTuck({ hidden }: { hidden: boolean }) {
  const ref = useRef<SVGSVGElement>(null);
  const engine = useRef<ReturnType<typeof drive> | null>(null);
  // the arrow you pressed goes away with the bar, or the tab with its return: the focus goes to the other one
  const pressed = useRef<number | null>(null);
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      pressed.current = event.target instanceof Element && event.target.closest(`${SHOW}, ${HIDE}`) ? wordsAt() : null;
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);
  useLayoutEffect(() => {
    const shell = ref.current!.closest<HTMLElement>(".app-shell")!;
    const run = drive(shell, ref.current!.querySelector("path")!);
    engine.current = run;
    window.addEventListener("resize", run.settle);
    return () => {
      window.removeEventListener("resize", run.settle);
      run.stop();
    };
  }, []);
  useLayoutEffect(() => {
    engine.current?.go(hidden, pressed.current);
    if (pressed.current === null) return;
    pressed.current = null;
    // with less motion the arrow is still on its way to being visible for a frame or two, and takes no focus until it is
    const hand = (tries: number) => {
      document.querySelector<HTMLElement>(hidden ? SHOW : HIDE)?.focus({ preventScroll: true });
      if (tries && document.activeElement === document.body) requestAnimationFrame(() => hand(tries - 1));
    };
    hand(5);
  }, [hidden]);
  return (
    <svg className="rc-rail-shape" ref={ref} aria-hidden="true">
      <path d="" transform={`translate(${2 * EDGE}) scale(-1 1)`} />
    </svg>
  );
}
