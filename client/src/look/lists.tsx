/**
 * The rows of a list in the new look (docs/plans/animations/PLAN.md, 7, 10 and 11): sorted or filtered, they glide to their new
 * place; their progress bars fill up to their number when you get to see them; a pressed name flies into the panel it opens.
 * In the look before it is a plain <tbody>.
 */
import { useEffect, useLayoutEffect, useRef, type ComponentProps } from "react";
import { EASE, play } from "./motion";
import { MS, countUp, moving, spring, useGlider } from "./moves";

// React keeps a row's element as long as the row is the same one, so the element itself says who it is
const names = new WeakMap<Element, string>();
let seq = 0;
const nameOf = (row: Element) => {
  const own = names.get(row) ?? `row ${++seq}`;
  names.set(row, own);
  return own;
};
const ROWS = { items: "tr", name: nameOf, ms: MS.rows, gap: MS.rowGap, ease: spring(0.86), enter: true };

export function Rows({ fills, flies, ...props }: ComponentProps<"tbody"> & { fills?: boolean; flies?: boolean }) {
  const body = useRef<HTMLTableSectionElement | null>(null);
  const rows = useGlider(body, ROWS);
  useLayoutEffect(() => rows.soon());
  useLayoutEffect(() => (fills && body.current && moving() ? fillBars(body.current) : undefined), [fills]);
  useEffect(() => (flies && body.current ? flyNames(body.current) : undefined), [flies]);
  return <tbody ref={body} {...props} />;
}

function fill(bar: HTMLElement, delay: number) {
  if (!parseFloat(bar.style.width)) return;
  play(bar, [{ width: "0%" }, {}], { duration: MS.fill, delay, easing: EASE.power, fill: "backwards" });
  const number = bar.closest(".hs-progress")?.querySelector("b")?.firstChild;
  if (number instanceof Text) countUp(number, MS.fill, delay);
}
/** Each bar once: the ones on screen as the page opens, the others as you come to them. */
function fillBars(list: HTMLElement) {
  const bars = [...list.querySelectorAll<HTMLElement>(".hs-progress-track > i")];
  const now = bars.filter((bar) => {
    const at = bar.getBoundingClientRect();
    return at.top < window.innerHeight && at.bottom > 0;
  });
  now.forEach((bar, i) => fill(bar, 90 + i * 55));
  if (typeof IntersectionObserver === "undefined") return undefined;
  const watch = new IntersectionObserver((all) =>
    all
      .filter((entry) => entry.isIntersecting)
      .forEach((entry, i) => {
        watch.unobserve(entry.target);
        const bar = entry.target.querySelector<HTMLElement>("i");
        if (bar) fill(bar, i * 55);
      })
  );
  // the track, not the bar: a bar at 0 has nothing to be seen by
  for (const bar of bars) if (!now.includes(bar) && bar.parentElement) watch.observe(bar.parentElement);
  return () => watch.disconnect();
}

const FLIGHT = 440;
function flyNames(list: HTMLElement) {
  const press = (event: MouseEvent) => {
    const link = event.target instanceof Element ? event.target.closest<HTMLElement>(".hs-link") : null;
    if (!link || !moving()) return;
    const from = link.getBoundingClientRect(),
      says = link.textContent ?? "";
    let tries = 0;
    const find = () => {
      const box = [...document.querySelectorAll<HTMLInputElement>('[role="dialog"] input')].find((one) => one.value === says);
      if (box) flight(link, says, from, box);
      else if (++tries < 12) requestAnimationFrame(find);
    };
    requestAnimationFrame(find);
  };
  list.addEventListener("click", press);
  return () => list.removeEventListener("click", press);
}
/** From the row to its field, in a small arc. The panel is on its way in itself, so the field is looked up again for every picture. */
function flight(link: HTMLElement, says: string, from: DOMRect, box: HTMLInputElement) {
  const own = getComputedStyle(link),
    field = getComputedStyle(box);
  const name = document.createElement("span");
  name.className = "rc-flying";
  name.textContent = says;
  name.setAttribute("aria-hidden", "true");
  name.style.font = own.font;
  name.style.color = own.color;
  document.body.append(name);
  const grows = parseFloat(field.fontSize) / parseFloat(own.fontSize) - 1,
    pad = parseFloat(field.paddingLeft) + parseFloat(field.borderLeftWidth);
  const ink = field.color;
  const hidden = play(box, [{ color: "transparent" }, { color: "transparent" }], { duration: FLIGHT * 2 });
  play(link, [{ opacity: 0.25 }, { opacity: 0.25, offset: 0.7 }, {}], { duration: FLIGHT + 200 });
  const t0 = performance.now();
  const tick = () => {
    const t = Math.min(1, (performance.now() - t0) / FLIGHT);
    // there, closed again, or somebody is already typing: the field speaks for itself
    if (t === 1 || !box.isConnected || box.value !== says) {
      name.remove();
      hidden?.cancel();
      return;
    }
    const to = box.getBoundingClientRect(),
      k = 1 - (1 - t) ** 4,
      arc = Math.sin(k * Math.PI);
    const x = from.left + (to.left + pad - from.left) * k,
      y = from.top + (to.top + to.height / 2 - from.height / 2 - from.top) * k - arc * 26;
    name.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale(${(1 + grows * k + arc * 0.12).toFixed(3)})`;
    if (k > 0.6) name.style.color = ink;
    requestAnimationFrame(tick);
  };
  tick();
}
