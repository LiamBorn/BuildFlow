/**
 * A save you can see (docs/plans/animations/PLAN.md, 15): while a form saves, its button carries `data-saving` and the sheet turns
 * a ring on it (look/parts.css); once it is saved the ring becomes a check, and only then does the form go on and close.
 * The words stay in the button for whoever listens to it. In the look before, and with less motion, nothing waits.
 */
import { EASE, play } from "./motion";
import { moving } from "./moves";

/** From the check's first stroke until the panel may go. */
const SEEN = 360;

/** What a button says about itself while its form saves: `<button {...saving(busy)}>`. */
export const saving = (busy: boolean) => (busy ? { "data-saving": "" } : {});

/** The ring stands in for the words, so the button keeps the width it was pressed at, whatever it says meanwhile. */
function keepWidth(event: SubmitEvent) {
  const button = event.submitter;
  if (!button || !moving()) return;
  button.style.width = getComputedStyle(button).width;
  const free = () => {
    if (button.hasAttribute("data-saving")) return;
    button.style.width = "";
    watch.disconnect();
  };
  const watch = new MutationObserver(free);
  watch.observe(button, { attributes: true, attributeFilter: ["data-saving"] });
  window.setTimeout(free, 400); // nothing was saved: the form had something to say first
}
if (typeof window !== "undefined") window.addEventListener("submit", keepWidth, true);

/** To be awaited between "it is saved" and closing. */
export async function showSaved(): Promise<void> {
  const button = moving() ? document.querySelector<HTMLElement>('button[data-saving=""]') : null;
  if (!button) return;
  button.dataset.saving = "saved";
  play(button, [{ scale: 1 }, { scale: 1.045, offset: 0.4 }, { scale: 1 }], { duration: 320, easing: EASE.out });
  await new Promise<void>((ok) => window.setTimeout(ok, SEEN));
}
