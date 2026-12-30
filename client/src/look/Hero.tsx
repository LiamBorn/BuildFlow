/**
 * How every page opens in the new look: the sky, the title in the middle, one big bar and a row of chips, the way Recastable's
 * Create page opens. Home and the other pages are the same piece (`Opening`), so they cannot drift apart: Home's bar opens
 * BuildFlow's search and every other page's bar searches or filters that page.
 *
 * The bar on Home is also where an assistant could come back, when its owner wants it to.
 */
import { Fragment, useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { ArrowDown, ArrowRight, ArrowUp, Search, X } from "lucide-react";
import { EASE, play, still } from "./motion";
import { SECTIONS } from "./sections";

export type HeroChip = { label: string; onClick: () => void; id: string };

/** Each word rises out of its own line; `sky` puts them in the sky's colour, as Recastable's first word is. */
function Words({ text, sky = false }: { text: string; sky?: boolean }) {
  return text.split(" ").map((word, i) => (
    <Fragment key={i}>
      {i > 0 && " "}
      <span className={`rc-hero-word${sky ? " is-sky" : ""}`} aria-hidden="true">
        <span>{word}</span>
      </span>
    </Fragment>
  ));
}

function Opening({
  page,
  className,
  top,
  topIn,
  title,
  sub,
  news,
  bar,
  meta,
  chips,
  chipsClass = "",
  children
}: {
  page: string;
  className: string;
  /** Stands in the row of pills along the page's top edge; on a narrow window, over the title. */
  top?: ReactNode;
  /** Class names for what goes into that row. */
  topIn?: string;
  title: ReactNode;
  sub: ReactNode;
  /** The card with the newest updates: it stands in the sky's corner, or here, above the bar. */
  news?: ReactNode;
  bar: ReactNode;
  meta?: ReactNode;
  chips: ReactNode;
  chipsClass?: string;
  children?: ReactNode;
}) {
  const ref = useRef<HTMLElement>(null);
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  useEffect(() => {
    const wide = window.matchMedia("(min-width: 1100px)");
    const place = () => setSlot(wide.matches ? document.getElementById("rc-top-slot") : null);
    place();
    wide.addEventListener("change", place);
    return () => wide.removeEventListener("change", place);
  }, []);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    // the title: words up out of their own line, 380 ms, 35 ms apart; then the line under it, the bar and the chips
    el.querySelectorAll(".rc-hero-word > span").forEach((word, i) =>
      play(word, [{ transform: "translateY(105%)" }, { transform: "none" }], {
        duration: 380,
        delay: i * 35,
        easing: EASE.out,
        fill: "backwards"
      })
    );
    el.querySelectorAll("[data-rise]").forEach((part, i) =>
      play(
        part,
        [
          { opacity: 0, transform: "translateY(10px)", filter: "blur(6px)" },
          { opacity: 1, transform: "none", filter: "blur(0)" }
        ],
        { duration: 280, delay: 90 + i * 60, easing: EASE.out, fill: "backwards" }
      )
    );
    el.querySelectorAll(".rc-chip").forEach((chip, i) =>
      play(
        chip,
        [
          { opacity: 0, transform: "translateY(8px)" },
          { opacity: 1, transform: "none" }
        ],
        { duration: 240, delay: 260 + i * 45, easing: EASE.out, fill: "backwards" }
      )
    );
  }, []);
  return (
    <header className={`rc-hero ${className} in`} data-sky={SECTIONS[page]?.sky} ref={ref}>
      {top && (slot ? createPortal(topIn ? <div className={topIn}>{top}</div> : top, slot) : <div className="rc-hero-top">{top}</div>)}
      {title}
      <p className="rc-hero-sub hs-home-sub" data-rise="">
        {sub}
      </p>
      {news}
      {bar}
      {meta && (
        <div className="rc-hero-meta" data-rise="">
          {meta}
        </div>
      )}
      <div className={`rc-chips ${chipsClass}`}>{chips}</div>
      {children}
    </header>
  );
}

export function LookHero({
  date,
  switcher,
  greeting,
  sub,
  news,
  meta,
  quote,
  cta,
  chips,
  controls,
  onSearch,
  children
}: {
  date: string;
  switcher?: ReactNode;
  greeting: string;
  sub: string;
  news?: ReactNode;
  meta: ReactNode;
  quote: string;
  cta: { label: string; onClick: () => void };
  chips: HeroChip[];
  controls: ReactNode;
  onSearch: () => void;
  children?: ReactNode;
}) {
  // "Working late, Matt": everything up to the comma wears the sky's colour
  const comma = greeting.indexOf(",") + 1;
  return (
    <Opening
      page="dashboard"
      className="cc-hero hs-home-head"
      // in the top row it is outside the page, and keeps the names the switcher is dressed by
      topIn="dash-rx hs-home"
      top={
        <>
          <span className="rc-top-text hs-home-date">{date}</span>
          {switcher}
        </>
      }
      title={
        <h1 className="rc-hero-title hs-home-greeting" aria-label={greeting}>
          {comma > 0 && <Words text={greeting.slice(0, comma)} sky />} <Words text={greeting.slice(comma).trim()} />
        </h1>
      }
      sub={sub}
      news={news}
      bar={
        <div className="rc-hero-bar" data-rise="">
          <button type="button" className="rc-hero-field" onClick={onSearch}>
            <Search size={20} aria-hidden="true" />
            <span>Search BuildFlow</span>
            <kbd>⌘K</kbd>
          </button>
          <button type="button" className="rc-hero-go" aria-label="Search" onClick={onSearch}>
            <ArrowUp size={20} />
          </button>
        </div>
      }
      meta={
        <>
          {meta}
          <span className="rc-hero-quote">{quote}</span>
        </>
      }
      chips={
        <>
          <button type="button" className="rc-chip is-main" onClick={cta.onClick}>
            {cta.label}
            <ArrowRight size={16} aria-hidden="true" />
          </button>
          {chips.map((chip, i) => (
            <button key={chip.id} type="button" className="rc-chip" onClick={chip.onClick}>
              <span className="rc-chip-n" aria-hidden="true">
                {i + 1}
              </span>
              {chip.label}
            </button>
          ))}
        </>
      }
    >
      {controls}
      {children}
    </Opening>
  );
}

/** Brings a part of the page up under the top buttons. */
export function goTo(where: string) {
  document.querySelector(where)?.scrollIntoView?.({ block: "start", behavior: still() ? "auto" : "smooth" });
}

/** The round blue button at the end of a page's bar: down to what the bar found. */
export function LookGo({ to, label = "Show the results" }: { to: string; label?: string }) {
  return (
    <button type="button" className="rc-hero-go" aria-label={label} title={label} onClick={() => goTo(to)}>
      <ArrowDown size={20} />
    </button>
  );
}

/** A page's bar with something other than a search in it: the report period, the TimeCard's week. */
export function LookBar({ icon, to, go, children }: { icon: ReactNode; to: string; go?: string; children: ReactNode }) {
  return (
    <div className="rc-hero-bar" data-rise="">
      <div className="rc-hero-field is-plain">
        {icon}
        {children}
      </div>
      <LookGo to={to} label={go} />
    </div>
  );
}

export type LookView = { id: string; label: string; count?: number | string };
export type LookChip = {
  id: string;
  label: string;
  onClick: () => void;
  icon?: ReactNode;
  /** The number in the disc: on the Schedule pages, the key that opens it. */
  n?: number | string;
  title?: string;
  here?: boolean;
};

export function LookOpening({
  page,
  name,
  rest,
  whole = false,
  id,
  tutorialId,
  tag,
  top,
  sub,
  search,
  bar,
  main,
  views,
  chips = [],
  actions,
  meta,
  children
}: {
  page: string;
  /** The page's name, in the sky's colour, and what is true of it right now: "Projects, 2 active". */
  name: string;
  rest?: string;
  /** The rest belongs to the heading itself ("The whole plan, at a glance."). */
  whole?: boolean;
  id?: string;
  tutorialId?: string;
  tag?: ReactNode;
  top?: ReactNode;
  sub: ReactNode;
  /** Typing in the bar searches the page; `to` is where its results stand. The page's filters stand beside it, as Month's do;
   * `clear` lets go of them all, and is there while one is set. */
  search?: {
    label: string;
    value: string;
    onChange: (value: string) => void;
    to: string;
    filters?: ReactNode;
    clear?: () => void;
  };
  /** What stands in the bar's place when the page is filtered some other way. */
  bar?: ReactNode;
  /** What you mostly come here to do; left out for somebody who may not. */
  main?: { label: string; onClick: () => void; icon?: ReactNode; title?: string; tutorialId?: string; disabled?: boolean };
  /** The page's saved views or sections, with how many each holds. */
  views?: {
    label: string;
    list: LookView[];
    current: string;
    onPick: (id: string) => void;
    /** The TimeCard's tabs are joined to the panel under them, and turn with the arrow keys. */
    tabs?: { id: (view: string) => string; controls: string; onKeyDown: (event: KeyboardEvent<HTMLButtonElement>) => void };
  };
  chips?: LookChip[];
  /** Anything that is more than a button: the Export menu. */
  actions?: ReactNode;
  meta?: ReactNode;
  children?: ReactNode;
}) {
  const label = whole && rest ? `${name}, ${rest}` : name;
  const heading = (words: ReactNode) => (
    <h1 className="rc-hero-name hs-index-title" id={id} aria-label={label} data-tutorial-id={tutorialId}>
      {words}
    </h1>
  );
  const first = <Words text={rest ? `${name},` : name} sky />;
  return (
    <Opening
      page={page}
      className="is-section hs-index-head"
      top={top && <span className="rc-top-text">{top}</span>}
      title={
        <div className="rc-hero-title">
          {whole ? (
            heading(
              <>
                {first} <Words text={rest ?? ""} />
              </>
            )
          ) : (
            <>
              {heading(first)}
              {rest && (
                <p className="rc-hero-rest">
                  <span className="rc-said">{rest}</span>
                  <Words text={rest} />
                </p>
              )}
            </>
          )}
          {tag}
        </div>
      }
      sub={sub}
      bar={
        search ? (
          <form
            className={`rc-hero-bar${search.filters ? " has-filters" : ""}`}
            data-rise=""
            role="search"
            onSubmit={(event) => {
              event.preventDefault();
              goTo(search.to);
            }}
          >
            <label className="rc-hero-field">
              <Search size={20} aria-hidden="true" />
              <input
                type="text"
                aria-label={search.label}
                placeholder={search.label}
                value={search.value}
                onChange={(event) => search.onChange(event.target.value)}
              />
            </label>
            {search.value && (
              <button type="button" className="rc-hero-clear" aria-label="Clear the search" onClick={() => search.onChange("")}>
                <X size={18} />
              </button>
            )}
            {search.filters}
            {search.clear && (
              <button type="button" className="rc-hero-unset" onClick={search.clear}>
                Clear filters
              </button>
            )}
            <button type="submit" className="rc-hero-go" aria-label="Show the results" title="Show the results">
              <ArrowDown size={20} />
            </button>
          </form>
        ) : (
          bar
        )
      }
      meta={meta}
      chipsClass="hs-index-actions"
      chips={
        <>
          {main && (
            <button
              type="button"
              className="rc-chip is-main"
              onClick={main.onClick}
              title={main.title}
              disabled={main.disabled}
              data-tutorial-id={main.tutorialId}
            >
              {main.icon}
              {main.label}
            </button>
          )}
          {views && (
            <div className="rc-chips-views" role="tablist" aria-label={views.label}>
              {views.list.map((view) => {
                const on = view.id === views.current;
                return (
                  <button
                    key={view.id}
                    type="button"
                    role="tab"
                    aria-selected={on}
                    className={`rc-chip${on ? " is-on" : ""}${view.count === undefined ? " is-bare" : ""}`}
                    onClick={() => views.onPick(view.id)}
                    {...(views.tabs && {
                      id: views.tabs.id(view.id),
                      "aria-controls": views.tabs.controls,
                      tabIndex: on ? 0 : -1,
                      onKeyDown: views.tabs.onKeyDown
                    })}
                  >
                    {view.label} {view.count !== undefined && <span className="rc-chip-n">{view.count}</span>}
                  </button>
                );
              })}
            </div>
          )}
          {chips.map((chip) => (
            <button
              key={chip.id}
              type="button"
              className={`rc-chip${chip.here ? " is-on" : ""}${chip.n === undefined ? " is-bare" : ""}${chip.n !== undefined ? " is-key" : ""}`}
              aria-current={chip.here ? "page" : undefined}
              title={chip.title}
              onClick={chip.onClick}
            >
              {chip.n !== undefined && (
                <span className="rc-chip-n" aria-hidden="true">
                  {chip.n}
                </span>
              )}
              {chip.icon}
              {chip.label}
            </button>
          ))}
          {actions}
        </>
      }
    >
      {children}
    </Opening>
  );
}
