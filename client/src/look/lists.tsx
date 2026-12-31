/**
 * The rows of a list in the new look (docs/plans/animations/PLAN.md, 7 and 10 to 14): sorted or filtered, they glide to their new
 * place; a new one drops in and glows once, a deleted one slides out; their progress bars fill up to their number when you get to
 * see them; a pressed name flies into the panel it opens; one gray glides along over the row under the mouse;
 * a press anywhere on a row opens it.
 * In the look before it is a plain <tbody>.
 */
import {
  Children,
  Component,
  isValidElement,
  useEffect,
  useLayoutEffect,
  useRef,
  type ComponentProps,
  type ReactNode,
  type RefObject
} from "react";
import { EASE, play } from "./motion";
import { lookOn } from "./switch";
import { MS, countUp, moving, spot, spring, useGlider } from "./moves";

// React keeps a row's element as long as the row is the same one, so the element itself says who it is
const names = new WeakMap<Element, string>();
let seq = 0;
const nameOf = (row: Element) => {
  const own = names.get(row) ?? `row ${++seq}`;
  names.set(row, own);
  return own;
};
const ROWS = { items: "tr", name: nameOf, ms: MS.rows, gap: MS.rowGap, ease: spring(0.86), enter: true };

type Props = ComponentProps<"tbody"> & {
  fills?: boolean;
  flies?: boolean;
  /** The keys of everything the list is about, whatever the search and the page leave of it: what is new here was added, what is missing was deleted. */
  all?: readonly string[];
};
export function Rows({ fills, flies, all, ...props }: Props) {
  const body = useRef<HTMLTableSectionElement | null>(null);
  const rows = useGlider(body, ROWS);
  useLayoutEffect(() => rows.soon());
  useLayoutEffect(() => (fills && body.current && moving() ? fillBars(body.current) : undefined), [fills]);
  useEffect(() => (flies && body.current ? flyNames(body.current) : undefined), [flies]);
  useEffect(() => (body.current && moving() ? followMouse(body.current) : undefined), []);
  useEffect(() => (body.current && lookOn() ? openWhole(body.current) : undefined), []);
  return (
    <>
      <tbody ref={body} {...props} />
      {all && (
        <ComeAndGo body={body} all={all}>
          {props.children}
        </ComeAndGo>
      )}
    </>
  );
}

/** More at once is an import or another company, not somebody adding or deleting a row. */
const A_FEW = 6;
type Leaving = { ghost: HTMLTableElement; into: HTMLElement }[];
type Changes = { body: RefObject<HTMLTableSectionElement | null>; all: readonly string[]; children: ReactNode };
/** What `now` has and `before` had not. Nothing at first: a list that was empty is filling, not growing. */
const extra = (now: readonly string[], before: readonly string[]) => {
  if (now === before || !before.length) return [];
  const had = new Set(before);
  const more = now.filter((key) => !had.has(key));
  return more.length > A_FEW ? [] : more;
};
/** The row elements by React's own key for them. */
function byKey(body: HTMLElement | null, children: ReactNode) {
  const keys: (string | null)[] = [];
  Children.forEach(children, (row) => isValidElement(row) && keys.push(row.key));
  return new Map(keys.map((key, i) => [key, body?.children[i]]));
}
class ComeAndGo extends Component<Changes> {
  /** Just before the page changes, a row that is about to go is still here to be measured. */
  getSnapshotBeforeUpdate(before: Changes): Leaving | null {
    const gone = extra(before.all, this.props.all);
    if (!gone.length || !moving()) return null;
    const rows = byKey(this.props.body.current, before.children);
    return gone.flatMap((key) => {
      const row = rows.get(key);
      return row instanceof HTMLTableRowElement ? (likeness(row) ?? []) : [];
    });
  }
  componentDidUpdate(before: Changes, _: unknown, leaving: Leaving | null) {
    for (const { ghost, into } of leaving ?? []) {
      into.append(ghost);
      const out = play(ghost, [{ opacity: 1 }, { transform: "translateX(-28px)", opacity: 0 }], {
        duration: MS.out,
        easing: EASE.in,
        fill: "forwards"
      });
      const away = () => ghost.remove();
      if (out) out.finished.then(away, away);
      else away();
    }
    const added = moving() ? extra(this.props.all, before.all) : [];
    if (!added.length) return;
    const rows = byKey(this.props.body.current, this.props.children);
    for (const key of added) {
      const row = rows.get(key);
      if (row instanceof HTMLTableRowElement) dropIn(row);
    }
  }
  render() {
    return null;
  }
}
/** A row's picture on its own, exactly over the row, to go out with while the others already close up. */
function likeness(row: HTMLTableRowElement) {
  const table = row.closest("table"),
    into = table?.parentElement;
  if (!table || !into) return null;
  const at = spot(row),
    from = spot(into);
  const ghost = document.createElement("table");
  ghost.className = `${table.className} rc-leaving`;
  ghost.setAttribute("aria-hidden", "true");
  ghost.setAttribute("inert", "");
  ghost.style.top = `${at.y - from.y}px`;
  ghost.style.width = `${table.offsetWidth}px`;
  const copy = row.cloneNode(true) as HTMLTableRowElement;
  [...row.cells].forEach((cell, i) => (copy.cells[i].style.width = `${cell.offsetWidth}px`));
  copy.style.height = `${row.offsetHeight}px`;
  ghost.createTBody().append(copy);
  ghost.tBodies[0].dataset.moved = "";
  return { ghost, into };
}
const GLOW = 1700;
/** The rows below are making room; the new one drops into it and glows once. */
function dropIn(row: HTMLTableRowElement) {
  const glow = "color-mix(in srgb, var(--rc-accent) 26%, transparent)";
  for (const cell of row.cells) {
    play(cell, [{ backgroundColor: glow }, { backgroundColor: glow, offset: 0.3 }, {}], {
      duration: GLOW,
      delay: MS.rows / 2,
      easing: EASE.move,
      fill: "backwards"
    });
    for (const thing of cell.children)
      play(thing, [{ opacity: 0, transform: "translateY(-10px)" }, {}], {
        duration: MS.room,
        delay: MS.rows / 2,
        easing: EASE.out,
        fill: "backwards"
      });
  }
}

/** A row is one tile, as a day of Month's is: pressing it anywhere does what pressing its name does. */
function openWhole(list: HTMLElement) {
  const press = (event: MouseEvent) => {
    const on = event.target instanceof Element ? event.target : null;
    if (!on || on.closest("a, button, input, select, textarea, label") || window.getSelection()?.toString()) return;
    on.closest("tr")?.querySelector<HTMLElement>(".hs-link")?.click();
  };
  list.addEventListener("click", press);
  return () => list.removeEventListener("click", press);
}

/** One gray for the whole list, over the row the mouse is on. A finger has none. */
function followMouse(list: HTMLElement) {
  const into = list.closest("table")?.parentElement;
  if (!into) return undefined;
  const gray = document.createElement("div");
  gray.className = "rc-row-gray";
  gray.setAttribute("aria-hidden", "true");
  let on: HTMLElement | null = null;
  const go = (row: HTMLElement | null) => {
    if (row === on && (!row || gray.offsetHeight === row.offsetHeight)) return;
    const shown = on !== null;
    on = row;
    if (!row) {
      gray.style.opacity = "0";
      play(gray, [{ opacity: 1 }, { opacity: 0 }], { duration: MS.point, easing: EASE.out });
      return;
    }
    if (!gray.isConnected) into.append(gray);
    const was = getComputedStyle(gray);
    const from = { transform: was.transform, height: was.height };
    const to = { transform: `translateY(${spot(row).y - spot(into).y}px)`, height: `${row.offsetHeight}px` };
    Object.assign(gray.style, to, { width: `${row.offsetWidth}px`, opacity: "1" });
    if (shown) play(gray, [from, to], { duration: MS.point, easing: EASE.out });
    else play(gray, [{ opacity: 0 }, { opacity: 1 }], { duration: MS.point, easing: EASE.out });
  };
  const over = (event: PointerEvent) => {
    if (event.pointerType !== "mouse") return;
    const row = event.target instanceof Element ? event.target.closest<HTMLElement>("tr") : null;
    go(row && list.contains(row) && !row.classList.contains("tc-group") ? row : null);
  };
  const leave = () => go(null);
  list.dataset.gray = ""; // the rows' own gray steps aside
  list.addEventListener("pointerover", over);
  list.addEventListener("pointerleave", leave);
  return () => {
    list.removeEventListener("pointerover", over);
    list.removeEventListener("pointerleave", leave);
    delete list.dataset.gray;
    gray.remove();
  };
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
