/** The megaphone of the bar at the left. Pointed at, it dips and calls out, and two waves of sound go from its mouth, as Recastable's does. */
import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import type { LucideProps } from "lucide-react";
import { play } from "./motion";

const about = (x: number, y: number) => ({ transformBox: "view-box", transformOrigin: `${x}px ${y}px` }) as const;
const WAVE = { ...about(20, 10), opacity: 0 };
/** Keyframes by the millisecond they fall on, the last one ending it. */
const move = (el: Element | null, steps: Array<[number, Keyframe]>, delay = 0) => {
  const end = steps[steps.length - 1][0];
  return play(
    el,
    steps.map(([at, frame]) => ({ ...frame, offset: at / end, easing: "ease-in-out" })),
    { duration: end, delay }
  );
};
const wave = (reach: number): Array<[number, Keyframe]> => [
  [0, { opacity: 0, transform: "translateX(-1.5px) scale(.7)" }],
  [130, { opacity: 1, transform: "translateX(0px) scale(1)" }],
  [480, { opacity: 0, transform: `translateX(${reach}px) scale(1.08)` }]
];

export const Megaphone = forwardRef<SVGSVGElement, LucideProps>(function Megaphone(
  { size = 24, strokeWidth = 2, color = "currentColor", absoluteStrokeWidth: _width, ...rest },
  outer
) {
  const svg = useRef<SVGSVGElement>(null);
  const horn = useRef<SVGGElement>(null);
  const handle = useRef<SVGPathElement>(null);
  const near = useRef<SVGPathElement>(null);
  const far = useRef<SVGPathElement>(null);
  useImperativeHandle(outer, () => svg.current!, []);
  useEffect(() => {
    const over = svg.current?.closest("button");
    if (!over) return undefined;
    const call = () => {
      if (horn.current?.getAnimations?.().length) return;
      move(horn.current, [
        [0, { transform: "translateX(0px) rotate(0deg) scale(1)" }],
        [150, { transform: "translateX(-.8px) rotate(5deg) scale(.95)" }],
        [360, { transform: "translateX(.6px) rotate(-9deg) scale(1.05)" }],
        [560, { transform: "translateX(0px) rotate(2deg) scale(.99)" }],
        [760, { transform: "translateX(0px) rotate(0deg) scale(1)" }]
      ]);
      move(handle.current, [
        [0, { transform: "rotate(0deg)" }],
        [180, { transform: "rotate(-7deg)" }],
        [400, { transform: "rotate(8deg)" }],
        [590, { transform: "rotate(-2deg)" }],
        [760, { transform: "rotate(0deg)" }]
      ]);
      move(near.current, wave(1.5), 250);
      move(far.current, wave(2.5), 330);
    };
    over.addEventListener("pointerenter", call);
    return () => over.removeEventListener("pointerenter", call);
  }, []);
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      overflow="visible"
      aria-hidden="true"
      {...rest}
      ref={svg}
    >
      <g ref={horn} style={about(7, 14)}>
        <path d="M11 6a13 13 0 0 0 8.4-2.8A1 1 0 0 1 21 4v12a1 1 0 0 1-1.6.8A13 13 0 0 0 11 14H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z" />
        <path ref={handle} style={about(8, 14)} d="M6 14a12 12 0 0 0 2.4 7.2 2 2 0 0 0 3.2-2.4A8 8 0 0 1 10 14" />
        <path d="M8 6v8" />
        <path ref={near} style={WAVE} d="M23 7.5a3.5 3.5 0 0 1 0 5" />
        <path ref={far} style={WAVE} d="M25 5.5a6.5 6.5 0 0 1 0 9" />
      </g>
    </svg>
  );
});
