/**
 * Home's opening in the new look: the sky, the greeting in the middle, and one big bar to type in, the way Recastable's Create
 * page opens. Everything the present banner says is here, word for word; the Dashboard passes it in.
 *
 * The bar opens BuildFlow's search. It is also where an assistant could come back, when its owner wants it to.
 */
import { Fragment, useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { ArrowRight, ArrowUp, Search } from "lucide-react";
import { EASE, play } from "./motion";

export type HeroChip = { label: string; onClick: () => void; id: string };

export function LookHero({
  date,
  switcher,
  greeting,
  sub,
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
  meta: ReactNode;
  quote: string;
  cta: { label: string; onClick: () => void };
  chips: HeroChip[];
  controls: ReactNode;
  onSearch: () => void;
  children?: ReactNode;
}) {
  const ref = useRef<HTMLElement>(null);
  // the date and the workspace stand in the row of pills along the page's top edge; on a narrow window, over the greeting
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
    // the greeting: words up out of their own line, 380 ms, 35 ms apart; then the line under it, the bar and the chips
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
  const words = greeting.split(" ");
  // "Working late, Matt": everything up to the comma wears the sky's colour, as Recastable's first word does
  const comma = words.findIndex((word) => word.endsWith(","));
  const top = (
    <>
      <span className="rc-top-text hs-home-date">{date}</span>
      {switcher}
    </>
  );
  return (
    <header className="rc-hero cc-hero hs-home-head in" ref={ref}>
      {/* the wrapper keeps the names the switcher is dressed by */}
      {slot ? createPortal(<div className="dash-rx hs-home">{top}</div>, slot) : <div className="rc-hero-top">{top}</div>}
      <h1 className="rc-hero-title hs-home-greeting" aria-label={greeting}>
        {words.map((word, i) => (
          <Fragment key={i}>
            {i > 0 && " "}
            <span className={`rc-hero-word${i <= comma ? " is-sky" : ""}`} aria-hidden="true">
              <span>{word}</span>
            </span>
          </Fragment>
        ))}
      </h1>
      <p className="rc-hero-sub hs-home-sub" data-rise="">
        {sub}
      </p>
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
      <div className="rc-hero-meta" data-rise="">
        {meta}
        <span className="rc-hero-quote">{quote}</span>
      </div>
      <div className="rc-chips">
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
      </div>
      {controls}
      {children}
    </header>
  );
}
