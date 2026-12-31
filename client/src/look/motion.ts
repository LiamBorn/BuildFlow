/** Recastable's movements, number for number. Everything checks for less motion first; without Web Animations it simply cuts. */
export const EASE = {
  out: "cubic-bezier(.2,0,0,1)",
  in: "cubic-bezier(.4,0,1,1)",
  move: "cubic-bezier(.2,0,.2,1)",
  sine: "cubic-bezier(.37,0,.63,1)",
  pop: "cubic-bezier(.22,1,.36,1)",
  /** the drawer's block: GSAP's power4.out */
  power: "cubic-bezier(.165,.84,.44,1)"
} as const;

export const still = () => typeof matchMedia === "undefined" || matchMedia("(prefers-reduced-motion: reduce)").matches;

export function play(el: Element | null | undefined, frames: Keyframe[], options: KeyframeAnimationOptions): Animation | null {
  return !el?.animate || still() ? null : el.animate(frames, options);
}

/** How far a spring has come after t seconds: 0 to 1, and a little past it on the way. */
export function springAt(damping: number, omega: number, t: number) {
  if (t <= 0) return 0;
  if (damping >= 1) return 1 - (1 + omega * t) * Math.exp(-omega * t);
  const wd = omega * Math.sqrt(1 - damping * damping);
  return 1 - Math.exp(-damping * omega * t) * (Math.cos(wd * t) + ((damping * omega) / wd) * Math.sin(wd * t));
}
