/**
 * The sky: Recastable's ModeSky with a picture of BuildFlow's own where its animal was: the hard hat on Home, and one for each
 * other page (sections.tsx), which does one small thing as its page opens (pictures.ts). All decoration, hidden from screen
 * readers, and still with less motion.
 */
import { useEffect, useRef } from "react";
import { EASE, play } from "./motion";
import { comeAlive } from "./pictures";

/** [px from the middle, px down (of 605), size, seconds a twinkle, where in it they start] */
const STARS = [
  [-459.9, 217.5, 11.7, 1.77, 0.86],
  [-29.9, 225.8, 11.4, 2.03, 0.714],
  [-330.6, 195.5, 15.1, 2.94, 0.383],
  [-382.1, 141.8, 16.8, 2.59, 0.554],
  [-19.6, 147.5, 11.7, 2.89, 0.012],
  [-282.3, 260.1, 16.6, 1.72, 0.384],
  [356, 242.3, 9.2, 2.62, 0.959],
  [-442.8, 306.8, 17.7, 3.12, 0.287],
  [-306.6, 333.8, 19.4, 2.8, 1],
  [276.5, 212.4, 11.1, 2.62, 0.024],
  [415.8, 344.4, 12.2, 3.01, 0.001],
  [458.2, 210.4, 17.7, 2.46, 0.226],
  [301, 105.9, 12.2, 2.53, 0.377],
  [-111.3, 127.6, 14.9, 2.53, 0.925],
  [-369.4, 393.2, 19.9, 2.86, 0.565],
  [-178.7, 245.9, 11.1, 3.14, 0.569],
  [377.5, 118.5, 9.9, 3.14, 0.691],
  [-194.9, 342.7, 12.4, 3.02, 0.483]
];
const STAR = "M12 0C12.7 8.2 15.8 11.3 24 12C15.8 12.7 12.7 15.8 12 24C11.3 15.8 8.2 12.7 0 12C8.2 11.3 11.3 8.2 12 0Z";

export type SkyKind = "auto" | "ui" | "gfx" | "animate" | "orange" | "purple" | "bronze" | "green" | "crimson" | "yellow" | "pink" | "blue";

/** `small` leaves a page more room under its opening than Home needs. */
export function Sky({ kind, room, art, small = false }: { kind: SkyKind; room: number; art: string; small?: boolean }) {
  const thing = useRef<HTMLDivElement>(null);
  const picture = useRef<HTMLImageElement>(null);
  // the picture grows in from 35% and 60 px lower: arriving, and at every change of sky
  useEffect(() => {
    play(thing.current, [{ opacity: 0 }, { opacity: 1 }], { duration: 150, delay: 50, fill: "backwards" });
    play(thing.current, [{ transform: "translateY(60px) scale(.35)" }, { transform: "none" }], {
      duration: 420,
      delay: 50,
      easing: EASE.pop,
      fill: "backwards"
    });
    return picture.current ? comeAlive(picture.current, art) : undefined;
  }, [art]);
  return (
    <div className="rc-sky" data-sky={kind} aria-hidden="true" style={{ height: room }}>
      <div className="rc-sky-fill" />
      <div className="rc-sky-stars">
        {STARS.map(([x, y, size, seconds, start], i) => (
          <svg
            key={i}
            viewBox="0 0 24 24"
            style={{
              width: size,
              height: size,
              left: `calc(50% + ${x - size / 2}px)`,
              top: (y * room) / 605 - size / 2,
              animationDuration: `${seconds}s`,
              animationDelay: `${(-start * seconds).toFixed(2)}s`
            }}
          >
            <path d={STAR} fill="#fff" />
          </svg>
        ))}
      </div>
      <div className={`rc-sky-spot${small ? " is-small" : ""}`}>
        <div className="rc-sky-halo" />
        <div className="rc-sky-bob">
          <div ref={thing}>
            <img ref={picture} src={art} alt="" />
          </div>
        </div>
      </div>
    </div>
  );
}
