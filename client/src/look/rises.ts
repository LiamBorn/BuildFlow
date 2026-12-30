/**
 * Blocks further down come up as you reach them (docs/plans/animations/PLAN.md, 19). What is on screen when the page opens has that
 * opening of its own. A block waits, unseen, only just below the edge; everything further down simply stands there, and all of it does
 * for a print.
 */
import { useCallback } from "react";
import { EASE, play } from "./motion";
import { MS, moving, WAITING } from "./moves";

const RISE = 34;
const GAP = 45;
/** How far below the edge a block starts waiting, and how much of it has to be in before it goes. */
const NEAR = 400;
const IN = 40;

/** Hand it to the page as a ref: `<div ref={useRises(".card")}>`. */
export function useRises(blocks: string) {
  return useCallback(
    (page: HTMLElement | null) => (page && moving() && typeof IntersectionObserver !== "undefined" ? rises(page, blocks) : undefined),
    [blocks]
  );
}

function rises(page: HTMLElement, blocks: string) {
  const root = page.closest(".content-scroll");
  const known = new WeakSet<Element>();
  const waiting = new Map<Element, Animation>();
  const free = (block: Element) => {
    waiting.get(block)?.cancel();
    waiting.delete(block);
    reached.unobserve(block);
  };
  const done = (block: Element) => {
    free(block);
    near.unobserve(block);
  };
  const near = new IntersectionObserver(
    (all) => {
      for (const { target, isIntersecting, boundingClientRect: at, rootBounds } of all) {
        if (!isIntersecting) {
          // jumped past: it is simply there when you come back up. Out of reach again below: it waits anew once it is near
          if (at.bottom < (rootBounds?.top ?? 0)) done(target);
          else free(target);
          continue;
        }
        if (waiting.has(target)) continue;
        // on screen already, as the page opened or after a jump, or too low ever to be IN: it stays as it is
        if (at.top < (rootBounds?.bottom ?? 0) - NEAR || at.height < IN + 8) {
          done(target);
          continue;
        }
        const one = play(target, [{ opacity: 0, translate: `0 ${RISE}px` }, { translate: "0 0" }], {
          duration: MS.rise,
          easing: EASE.power,
          fill: "backwards"
        });
        if (!one) continue;
        one.id = WAITING;
        one.pause();
        waiting.set(target, one);
        reached.observe(target);
      }
    },
    { root, rootMargin: `0px 0px ${NEAR}px 0px` }
  );
  const reached = new IntersectionObserver(
    (all) => {
      let turn = 0;
      for (const { target, isIntersecting } of all) {
        const one = waiting.get(target);
        if (!one) continue;
        if (!isIntersecting) continue;
        waiting.delete(target);
        done(target);
        one.effect?.updateTiming({ delay: turn++ * GAP });
        one.id = "";
        one.play();
        // a block in a block comes up with it
        for (const inside of target.querySelectorAll(blocks)) done(inside);
      }
    },
    // it waits RISE below its place, so its place is IN inside the edge when it is seen this far
    { root, rootMargin: `0px 0px ${RISE - IN}px 0px` }
  );
  const look = () => {
    for (const block of page.querySelectorAll(blocks)) {
      if (known.has(block)) continue;
      known.add(block);
      near.observe(block);
    }
  };
  let asked = 0;
  const later = new MutationObserver(() => {
    asked ||= requestAnimationFrame(() => {
      asked = 0;
      look();
    });
  });
  look();
  later.observe(page, { childList: true, subtree: true });
  const all = () => [...waiting.keys()].forEach(done);
  window.addEventListener("beforeprint", all);
  return () => {
    window.removeEventListener("beforeprint", all);
    cancelAnimationFrame(asked);
    later.disconnect();
    near.disconnect();
    reached.disconnect();
    all();
  };
}
