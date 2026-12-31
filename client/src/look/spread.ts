/**
 * Dark opens from the button that was pressed, like a drop of ink, and Light the same way (docs/plans/animations/PLAN.md, 21). The
 * browser keeps a picture of the page as it was and shows the new one in a growing circle over it. Where it can't, it simply changes.
 */
import { flushSync } from "react-dom";
import { EASE, play } from "./motion";
import { moving } from "./moves";

const SPREAD = 620;

/** `mode` is what was chosen: when the page already looks like that, there is nothing to spread. */
export function spreadFrom(from: Element, mode: string, change: () => void) {
  const root = document.documentElement;
  const next = mode === "system" ? (window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark") : mode;
  if (!moving() || typeof document.startViewTransition !== "function" || next === root.dataset.rcMode) return change();
  const at = from.getBoundingClientRect(),
    x = at.left + at.width / 2,
    y = at.top + at.height / 2;
  const far = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
  root.dataset.rcSpreads = "";
  const go = document.startViewTransition(() => flushSync(change));
  go.ready
    .then(() =>
      play(root, [{ clipPath: `circle(0px at ${x}px ${y}px)` }, { clipPath: `circle(${far}px at ${x}px ${y}px)` }], {
        duration: SPREAD,
        easing: EASE.move,
        pseudoElement: "::view-transition-new(root)"
      })
    )
    .catch(() => undefined); // the page went to the background, or another change came first: it has changed all the same
  void go.finished.finally(() => delete root.dataset.rcSpreads);
}
