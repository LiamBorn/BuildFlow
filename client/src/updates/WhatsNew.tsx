/**
 * What's new, at the top left of Home: a small card with the newest updates (updates.ts), one at a time, as Recastable's. It comes a
 * moment after the greeting, once: closing it in any way keeps it away until something is added, and so does reading the Updates page.
 *
 * It stands in the sky's empty corner under the Bookmarks button, over the page, so nothing moves for it, and keeps clear of the
 * picture, the greeting and the big bar. Where that corner is too narrow (a tablet, a phone) it stands above the bar instead, in the
 * page's own flow. It never takes the focus: Tab reaches it, a screen reader hears each update as it comes, and in it Esc closes it
 * and the arrow keys turn it.
 */
import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { ArrowRight, X } from "lucide-react";
import { EASE, play } from "../look/motion";
import { MS, glide, moving, spot } from "../look/moves";
import { markSeen, useSeen } from "./seen";
import { UpdateTile, type OpenUpdate } from "./UpdatesPage";
import { formatUpdateDate, newsFor } from "./updates";

/** How long it waits, so that it comes after the greeting's words. */
const WAIT = 900;
/** Its width in the corner, the narrowest it goes there, and what it keeps clear of everything else. */
const WIDE = 328;
const NARROW = 264;
const CLEAR = 16;
/** Its distance from the page's edge and from the buttons above it. */
const IN = 12;
/** The least of it that is worth showing there: its head, two lines and its buttons. The rest of its words scroll. */
const LEAST = 190;

type Place = { left: number; top: number; width: number; tall: number | null } | "bar";
const same = (a: Place | null, b: Place) => JSON.stringify(a) === JSON.stringify(b);

/** The page's own column, from the opening down: everything the card could cover. */
function around(slot: HTMLElement) {
  const hero = slot.closest<HTMLElement>(".rc-hero");
  const parts = [...(hero?.children ?? []), ...(hero?.parentElement?.children ?? [])].filter(
    (el): el is HTMLElement => el instanceof HTMLElement && el !== hero && el !== slot && el.offsetWidth > 1
  );
  const picture = document.querySelector<HTMLElement>(".content-scroll > .rc-sky .rc-sky-spot");
  return picture ? [picture, ...parts] : parts;
}

/** Where there is room for it. Everything is measured where it stands in the layout, whatever is moving it at the moment. */
function place(slot: HTMLElement, card: HTMLElement): Place {
  const frame = slot.closest<HTMLElement>(".main-panel");
  const row = frame?.querySelector<HTMLElement>(".rc-top-row");
  if (!frame || !row) return "bar";
  const left = spot(frame).x + IN;
  const top = spot(row).y + row.offsetHeight + IN;
  // standing above the bar it has pushed down what is under it
  const pushed = slot.offsetHeight;
  const under = spot(slot).y;
  const boxes = around(slot).map((el) => {
    const at = spot(el);
    return { left: at.x, right: at.x + el.offsetWidth, top: at.y - (at.y > under ? pushed : 0) };
  });
  const words = card.querySelector<HTMLElement>(".rc-news-words");
  const kept = card.style.cssText;
  let best: Exclude<Place, "bar"> | null = null;
  for (let width = WIDE; width >= NARROW; width -= 8) {
    const room =
      Math.min(...boxes.filter((box) => box.left < left + width + CLEAR && box.right > left).map((box) => box.top)) - CLEAR - top;
    if (room < LEAST) continue;
    card.style.cssText = `position:absolute;width:${width}px;max-height:none`;
    const tall = card.offsetHeight + (words ? words.scrollHeight - words.clientHeight : 0);
    if (tall <= room) {
      best = { left, top, width, tall: null };
      break;
    }
    if (room > (best?.tall ?? 0)) best = { left, top, width, tall: Math.floor(room) };
  }
  card.style.cssText = kept;
  if (!best) return "bar";
  const from = card.offsetParent instanceof HTMLElement ? spot(card.offsetParent) : { x: 0, y: 0 };
  return { ...best, left: best.left - from.x, top: best.top - from.y };
}

export function WhatsNew({ userId, onOpen, onAll }: { userId: string; onOpen: OpenUpdate; onAll: () => void }) {
  const id = useId();
  const slot = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLElement>(null);
  const words = useRef<HTMLDivElement>(null);
  const next = useRef<HTMLButtonElement>(null);
  const { updates, more } = newsFor(useSeen("card", userId), useSeen("page", userId));
  const [ready, setReady] = useState(false);
  const [step, setStep] = useState(0);
  const [at, setAt] = useState<Place | null>(null);
  const leaving = useRef(false);
  useEffect(() => {
    const wait = window.setTimeout(() => setReady(true), WAIT);
    return () => window.clearTimeout(wait);
  }, []);
  const now = Math.min(step, updates.length - 1);
  const update = ready ? updates[now] : undefined;
  const open = update !== undefined;

  // the corner, or above the bar: looked at before it is drawn, and again when the window or what is around it changes
  useLayoutEffect(() => {
    if (!open || !slot.current) return undefined;
    const look = () => {
      if (!slot.current || !card.current) return;
      const found = place(slot.current, card.current);
      setAt((was) => (same(was, found) ? was : found));
    };
    look();
    if (typeof ResizeObserver === "undefined") return undefined;
    const watch = new ResizeObserver(look);
    const main = slot.current.closest(".main-panel");
    for (const el of [main, ...around(slot.current)]) if (el) watch.observe(el);
    return () => watch.disconnect();
  }, [open, now]);

  const shown = open && at !== null;
  useLayoutEffect(() => {
    if (!shown) return;
    play(
      card.current,
      [
        { opacity: 0, transform: "translateY(12px)" },
        { opacity: 1, transform: "none" }
      ],
      { duration: 180, easing: EASE.out }
    );
  }, [shown]);
  useLayoutEffect(() => {
    if (!shown) return;
    play(
      words.current,
      [
        { opacity: 0, transform: "translateY(8px)" },
        { opacity: 1, transform: "none" }
      ],
      { duration: 240, easing: EASE.out }
    );
  }, [shown, now]);
  // above the bar, the page under it glides down to make room and back up when it goes
  const tall = useRef(0);
  useLayoutEffect(() => {
    const el = slot.current;
    if (!el) return;
    const height = el.offsetHeight;
    const by = tall.current - height;
    tall.current = height;
    if (Math.abs(by) < 2 || !moving()) return;
    for (let up: Element | null = el; up && !up.matches(".bfm-page, .content-scroll"); up = up.parentElement)
      for (let one = up.nextElementSibling; one; one = one.nextElementSibling) glide(one, 0, by, { duration: MS.notice, easing: EASE.out });
  });

  const close = (then?: () => void) => {
    if (leaving.current) return;
    const inside = card.current?.contains(document.activeElement) ?? false;
    const gone = () => {
      leaving.current = false;
      if (inside && !then) document.querySelector<HTMLElement>(".rc-hero-field")?.focus({ preventScroll: true });
      markSeen("card", userId);
      then?.();
    };
    const out = play(
      card.current,
      [
        { opacity: 1, transform: "none" },
        { opacity: 0, transform: "translateY(6px)" }
      ],
      { duration: 120, easing: EASE.in, fill: "forwards" }
    );
    if (!out) return gone();
    leaving.current = true;
    out.finished.then(gone, gone);
  };

  const last = now === updates.length - 1;
  const turn = (to: number) => {
    // Back goes away on the first one: the focus it had goes to Next
    if (to === 0 && document.activeElement?.matches(".rc-news-back")) next.current?.focus();
    setStep(to);
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key === "Escape") close();
    else if (event.key === "ArrowRight" && !last) turn(now + 1);
    else if (event.key === "ArrowLeft" && now > 0) turn(now - 1);
    else return;
    event.preventDefault();
    event.stopPropagation();
  };

  const count = updates.length > 1 ? `${now + 1} of ${updates.length}` : "";
  const says = update && `${update.summary}${last && more > 0 ? ` And ${more} more on the Updates page.` : ""}`;
  const corner = at !== null && at !== "bar" ? at : null;
  return (
    <div className="rc-news-slot" ref={slot}>
      <p className="rc-said" role="status">
        {update && `What’s new${count && `, ${count}`}: ${update.title}. ${says}`}
      </p>
      {update && (
        <section
          className="rc-news"
          role="dialog"
          aria-modal="false"
          aria-labelledby={`${id}-title`}
          aria-describedby={`${id}-says`}
          data-place={at === null ? "none" : corner ? "sky" : "bar"}
          style={corner ? { left: corner.left, top: corner.top, width: corner.width, maxHeight: corner.tall ?? undefined } : undefined}
          onKeyDown={onKeyDown}
          ref={card}
        >
          <div className="rc-news-head">
            <UpdateTile icon={update.icon} />
            <p>
              What&rsquo;s new · {formatUpdateDate(update.date)}
              {count && ` · ${count}`}
            </p>
            <button type="button" className="rc-news-x" aria-label="Close what’s new" onClick={() => close()}>
              <X size={18} />
            </button>
          </div>
          <div className="rc-news-words" data-cut={corner?.tall ? "" : undefined} ref={words}>
            <h2 id={`${id}-title`}>{update.title}</h2>
            <p id={`${id}-says`}>{says}</p>
            {update.link && (
              <button type="button" className="rc-post-open" onClick={() => close(() => onOpen(update.link!))}>
                {update.link.label}
                <ArrowRight size={16} aria-hidden="true" />
              </button>
            )}
          </div>
          <div className="rc-news-foot">
            {updates.length > 1 && (
              <span className="rc-news-dots" aria-hidden="true">
                {updates.map((one, i) => (
                  <i key={one.id} data-on={i === now ? "" : undefined} />
                ))}
              </span>
            )}
            {now > 0 ? (
              <button type="button" className="rc-news-back" onClick={() => turn(now - 1)}>
                Back
              </button>
            ) : (
              <button type="button" onClick={() => close(onAll)}>
                All updates
              </button>
            )}
            <button type="button" className="is-main" ref={next} onClick={() => (last ? close() : turn(now + 1))}>
              {last ? "Got it" : "Next"}
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
