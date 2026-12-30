/**
 * The box that can't be right says so itself (docs/plans/animations/PLAN.md, 16): once somebody sends a form, the boxes that hold it
 * up shake their heads, with a red edge. What the browser finds by itself (an empty box that has to be filled in) comes as `invalid`;
 * what a form finds, now or after asking the server, it marks with aria-invalid, which screen readers read out as well.
 */
import { EASE, play } from "./motion";
import { moving } from "./moves";

const SHAKE = 380;
const EDGE = 1500;
const shaking = new WeakSet<Element>();

export function shake(box: Element) {
  if (shaking.has(box) || !moving()) return;
  shaking.add(box);
  window.setTimeout(() => shaking.delete(box), SHAKE);
  play(
    box,
    [0, -7, 6, -4, 3, -1, 0].map((x) => ({ translate: `${x}px 0` })),
    { duration: SHAKE, easing: EASE.out }
  );
  const edge = (width: number) => `0 0 0 ${width}px var(--rc-err)`;
  play(box, [{ boxShadow: edge(2) }, { boxShadow: edge(2), offset: 0.6 }, { boxShadow: edge(0) }], { duration: EDGE });
}

const WRONG = '[aria-invalid="true"]';
/** The form that was sent last. Its marks count until somebody types in it again: nobody is told off while still filling it in. */
let sent: { form: HTMLElement; watch: MutationObserver } | null = null;
const settle = () => {
  sent?.watch.disconnect();
  sent = null;
};
function onSubmit(event: Event) {
  settle();
  const form = event.target;
  if (!(form instanceof HTMLElement) || !moving()) return;
  // what it finds at once stands there in the next picture; what the server finds comes later
  requestAnimationFrame(() => form.querySelectorAll(WRONG).forEach(shake));
  const watch = new MutationObserver((all) => {
    for (const { target } of all) if (target instanceof Element && target.matches(WRONG)) shake(target);
  });
  watch.observe(form, { subtree: true, attributes: true, attributeFilter: ["aria-invalid"] });
  sent = { form, watch };
}
if (typeof window !== "undefined") {
  window.addEventListener("submit", onSubmit, true);
  window.addEventListener("invalid", (event) => event.target instanceof Element && shake(event.target), true);
  window.addEventListener("input", (event) => event.target instanceof Node && sent?.form.contains(event.target) && settle(), true);
}

/** What a form says of a box: `<input {...wrong(problem === "finish")}>`. */
export const wrong = (is: boolean) => (is ? { "aria-invalid": true as const } : {});
