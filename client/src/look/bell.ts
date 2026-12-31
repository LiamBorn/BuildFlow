/** The bell rings by itself when something new has come in (docs/plans/animations/PLAN.md, 17): once, however much came in together. */
import { useEffect, useRef } from "react";
import { EASE, play } from "./motion";
import { moving, spring } from "./moves";

const RING = 900;

/** `items` is everything in the bell's list, `news` says whether one of them is worth a ring. Hand the ref to the bell's button. */
export function useRings<T extends { id: string }>(items: readonly T[], news: (item: T) => boolean) {
  const bell = useRef<HTMLButtonElement>(null);
  const known = useRef<Set<string> | null>(null);
  useEffect(() => {
    const before = known.current;
    known.current = new Set(items.map((item) => item.id));
    if (!before || !moving() || !items.some((item) => !before.has(item.id) && news(item))) return;
    play(
      bell.current?.querySelector("svg"),
      [0, 16, -13, 10, -7, 4, -2, 0].map((turn) => ({ rotate: `${turn}deg` })),
      { duration: RING, easing: EASE.out }
    );
    play(bell.current?.querySelector(".bubble"), [{ scale: 0.3 }, { scale: 1 }], {
      duration: 320,
      delay: 80,
      easing: spring(0.5),
      fill: "backwards"
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- a list that changed is the moment; what counts as news is asked then
  }, [items]);
  return bell;
}
