/**
 * The parts around every page in the new look: the list down the side, the drawer behind the page, the pill, the phone's tabs
 * and the window Settings opens in. The rail is BuildFlow's own Sidebar, dressed by frame.css, so nothing it does is lost.
 */
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import {
  CalendarDays,
  CalendarRange,
  ChartNoAxesGantt,
  CircleArrowUp,
  ClipboardList,
  Ellipsis,
  Grid2X2,
  Kanban,
  Link2,
  Menu,
  MessageSquareText,
  Search,
  Star,
  X,
  type LucideIcon
} from "lucide-react";
import { useHoldFocus } from "./focus";
import { EASE, play, still } from "./motion";
import { Pill, type PillItem, type PillState } from "./Pill";
import { Sky, type SkyKind } from "./Sky";
import { dressLook } from "./switch";

export type LookPage = { id: string; label: string; icon: LucideIcon };
type Link = { hash: string; label: string; detail?: string; page: string };
export type LookProps = {
  page: string;
  mode: string;
  colors: string;
  /** The font picked in Preferences, as a family list; null while it is the look's own. */
  font: string | null;
  pages: LookPage[];
  counts: Record<string, number>;
  bookmarks: string[];
  links: Link[];
  viewLink: () => Link | null;
  locked: (page: string) => boolean;
  tag: (page: string) => string | null;
  onOpen: (page: string) => void;
  onLocked: (page: string) => void;
  onSearch: () => void;
  onSettings: () => void;
  onToggleBookmark: (page: string) => void;
  onOpenLink: (link: Link) => void;
  onToggleLink: (link: Link) => void;
};

const OPEN_DRAWER = "bf:look-drawer";
export const openDrawer = () => window.dispatchEvent(new CustomEvent(OPEN_DRAWER));
/** The phone's own parts (the tabs, the row of Schedule pages) are only in the page on a phone. */
const PHONE = "(max-width: 767px)";
const onPhone = () => window.matchMedia?.(PHONE).matches ?? false;
function watchPhone(tell: () => void) {
  const query = window.matchMedia?.(PHONE);
  query?.addEventListener?.("change", tell);
  return () => query?.removeEventListener?.("change", tell);
}
const usePhone = () => useSyncExternalStore(watchPhone, onPhone, () => false);
const shell = () => document.querySelector<HTMLElement>(".app-shell.hs-shell");

/** Each Schedule page has its own sky, as each of Recastable's skills has. */
const SKY_OF: Record<string, SkyKind> = { schedule: "auto", month: "ui", kanban: "gfx", gantt: "animate" };
const PILL: PillItem[] = [
  { id: "schedule", label: "Schedule", icon: <CalendarDays size={16} />, sky: "auto" },
  { id: "month", label: "Month", icon: <CalendarRange size={16} />, sky: "ui" },
  { id: "kanban", label: "Kanban", icon: <Kanban size={16} />, sky: "gfx" },
  { id: "gantt", label: "Gantt", icon: <ChartNoAxesGantt size={16} />, sky: "animate" }
];
const GROUPS: Array<{ title: string; pages: string[] }> = [
  { title: "Operations", pages: ["projects", "crews"] },
  { title: "Resources", pages: ["inventory"] },
  { title: "Field", pages: ["field", "delayIQs"] },
  { title: "Reporting", pages: ["reports"] },
  { title: "TimeCard", pages: ["timecard"] }
];
export const hasSideList = (page: string) => GROUPS.some((group) => group.pages.includes(page));

// ---------- the list down the side ----------
function SideList(props: LookProps) {
  const list = useRef<HTMLDivElement>(null);
  const light = useRef<HTMLSpanElement>(null);
  const names = useId();
  useLayoutEffect(() => {
    const on = list.current?.querySelector<HTMLElement>('[aria-current="page"]')?.parentElement;
    if (!light.current) return;
    light.current.hidden = !on;
    if (on) light.current.style.transform = `translateY(${on.offsetTop}px)`;
  }, [props.page]);
  return (
    <aside className="rc-side" aria-label="Pages">
      <button type="button" className="rc-side-search" onClick={props.onSearch}>
        <Search size={16} aria-hidden="true" />
        Search BuildFlow
      </button>
      <div className="rc-side-list" ref={list}>
        <span className="rc-side-light" ref={light} aria-hidden="true" />
        {GROUPS.map((group) => (
          <section key={group.title} role="group" aria-labelledby={`${names}${group.title}`}>
            <p className="rc-side-title" id={`${names}${group.title}`}>
              {group.title}
            </p>
            {group.pages.map((id) => {
              const page = props.pages.find((entry) => entry.id === id);
              if (!page) return null;
              const starred = props.bookmarks.includes(id);
              const locked = props.locked(id);
              const tag = props.tag(id);
              return (
                <div className="rc-side-row" key={id}>
                  <button
                    type="button"
                    aria-current={props.page === id ? "page" : undefined}
                    onClick={() => (locked ? props.onLocked(id) : props.onOpen(id))}
                  >
                    <span>{page.label}</span>
                    {tag && <em className="rc-tag">{tag}</em>}
                    {locked && <CircleArrowUp size={16} aria-label="Add-on" />}
                    {props.counts[id] !== undefined && <span className="rc-count">{props.counts[id]}</span>}
                  </button>
                  <button
                    type="button"
                    className={`rc-side-star${starred ? " is-on" : ""}`}
                    aria-pressed={starred}
                    aria-label={starred ? `Remove ${page.label} from bookmarks` : `Bookmark ${page.label}`}
                    onClick={() => props.onToggleBookmark(id)}
                  >
                    <Star size={14} />
                  </button>
                </div>
              );
            })}
          </section>
        ))}
      </div>
    </aside>
  );
}

/** Inside the scroller, so it leaves with the page: Home's big sky with the hard hat, a low band on each Schedule page. */
export function LookSky({ page }: { page: string }) {
  const home = page === "dashboard";
  const kind = home ? "auto" : SKY_OF[page];
  return kind ? <Sky kind={kind} room={home ? 380 : 200} art={home ? "/look/hat.svg" : undefined} /> : null;
}

/** Inside the page's frame, behind and beside the page itself. */
export function LookInside(props: LookProps) {
  const sky = SKY_OF[props.page];
  const phone = usePhone();
  const starred = props.bookmarks.length + props.links.length;
  return (
    <>
      {hasSideList(props.page) && <SideList {...props} />}
      <div className="rc-top-row">
        <button type="button" className="rc-top rc-top-left" onClick={openDrawer} aria-label={`Bookmarks (${starred})`}>
          <Menu size={18} aria-hidden="true" />
          <span>Bookmarks</span>
          {starred > 0 && <span className="rc-count">{starred}</span>}
        </button>
        <div className="rc-top-slot" id="rc-top-slot" />
      </div>
      {sky && phone && (
        <div className="rc-phone-pages" role="radiogroup" aria-label="Schedule pages">
          {PILL.map((item) => (
            <button key={item.id} type="button" role="radio" aria-checked={item.id === props.page} onClick={() => props.onOpen(item.id)}>
              {item.label}
            </button>
          ))}
        </div>
      )}
    </>
  );
}

// ---------- the drawer behind the page ----------
function Drawer({ open, onClose, ...props }: LookProps & { open: boolean; onClose: () => void }) {
  const panel = useRef<HTMLElement>(null);
  const block = useRef<HTMLDivElement>(null);
  const line = useRef<HTMLSpanElement>(null);
  const anims = useRef<Array<Animation | null>>([]);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    anims.current.forEach((a) => a?.cancel());
    anims.current = [
      play(
        block.current,
        [
          { transform: "translateX(-80px)", opacity: 0 },
          { transform: "none", opacity: 1 }
        ],
        { duration: open ? 940 : 510, easing: EASE.power, direction: open ? "normal" : "reverse", fill: "both" }
      ),
      play(line.current, [{ transform: "scaleX(0)" }, { transform: "none" }], {
        duration: open ? 480 : 300,
        easing: "cubic-bezier(.33,1,.68,1)",
        direction: open ? "normal" : "reverse",
        fill: "both"
      })
    ];
  }, [open]);
  useHoldFocus(panel, open, { first: ".rc-round", back: ".rc-top-left" });
  const go = (action: () => void) => () => {
    onClose();
    action();
  };
  const link = props.viewLink();
  const pinned = link ? props.links.some((entry) => entry.hash === link.hash) : false;
  const here = props.pages.find((entry) => entry.id === props.page);
  const hereOn = here ? props.bookmarks.includes(here.id) : false;
  return (
    <aside className="rc-drawer" aria-label="Bookmarks" inert={!open} aria-hidden={!open} ref={panel}>
      <div className="rc-drawer-head">
        <h2>Bookmarks</h2>
        <button type="button" className="rc-round" aria-label="Close" onClick={onClose}>
          <X size={18} />
        </button>
      </div>
      <span className="rc-drawer-line" ref={line} aria-hidden="true" />
      <div className="rc-drawer-block" ref={block}>
        {props.bookmarks.length + props.links.length === 0 && (
          <p className="rc-drawer-empty">No bookmarks yet. Hover a category in the sidebar and star a page to keep it here.</p>
        )}
        {props.bookmarks.map((id) => {
          const page = props.pages.find((entry) => entry.id === id);
          if (!page) return null;
          const Icon = page.icon;
          return (
            <div className="rc-drawer-row" key={id}>
              <button type="button" aria-current={props.page === id ? "page" : undefined} onClick={go(() => props.onOpen(id))}>
                <Icon size={18} aria-hidden="true" />
                <span>{page.label}</span>
              </button>
              <button
                type="button"
                className="rc-drawer-x"
                aria-label={`Remove ${page.label} from bookmarks`}
                onClick={() => props.onToggleBookmark(id)}
              >
                <X size={14} />
              </button>
            </div>
          );
        })}
        {props.links.map((entry) => (
          <div className="rc-drawer-row" key={entry.hash}>
            <button type="button" title={entry.detail} onClick={go(() => props.onOpenLink(entry))}>
              <Link2 size={18} aria-hidden="true" />
              <span>{entry.label}</span>
            </button>
            <button
              type="button"
              className="rc-drawer-x"
              aria-label={`Remove ${entry.label} from bookmarks`}
              onClick={() => props.onToggleLink(entry)}
            >
              <X size={14} />
            </button>
          </div>
        ))}
        {link && (
          <button type="button" className="rc-drawer-add" onClick={() => props.onToggleLink(link)}>
            <Link2 size={16} aria-hidden="true" />
            {pinned ? `Unpin this view · ${link.label}` : `Bookmark this view · ${link.label}`}
          </button>
        )}
        {here && here.id !== "bookmarks" && (
          <button type="button" className="rc-drawer-add" onClick={() => props.onToggleBookmark(here.id)}>
            <Star size={16} aria-hidden="true" />
            {hereOn ? `Remove ${here.label}` : `Bookmark ${here.label}`}
          </button>
        )}
      </div>
    </aside>
  );
}

// ---------- the phone: tabs along the foot, everything else in a sheet ----------
const TABS: Array<{ id: string; label: string; icon: LucideIcon; covers: string[] }> = [
  { id: "dashboard", label: "Home", icon: Grid2X2, covers: ["dashboard"] },
  { id: "schedule", label: "Schedule", icon: CalendarDays, covers: ["schedule", "month", "kanban", "gantt"] },
  { id: "search", label: "Search", icon: Search, covers: [] },
  { id: "field", label: "Field", icon: ClipboardList, covers: ["field", "delayIQs"] },
  { id: "more", label: "More", icon: Ellipsis, covers: ["bookmarks", "projects", "crews", "inventory", "reports", "timecard"] }
];
function Tabs(props: LookProps) {
  const [open, setOpen] = useState(false);
  const sheet = useRef<HTMLDivElement>(null);
  const scrim = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    play(scrim.current, [{ opacity: 0 }, { opacity: 1 }], { duration: 120 });
    play(sheet.current, [{ transform: "translateY(100%)" }, { transform: "none" }], { duration: 220, easing: EASE.out });
  }, [open]);
  const close = (then?: () => void) => {
    const a = play(sheet.current, [{ transform: "none" }, { transform: "translateY(100%)" }], {
      duration: 160,
      easing: EASE.in,
      fill: "forwards"
    });
    play(scrim.current, [{ opacity: 1 }, { opacity: 0 }], { duration: 120, fill: "forwards" });
    const done = () => {
      setOpen(false);
      then?.();
    };
    if (a) a.finished.then(done, done);
    else done();
  };
  useHoldFocus(sheet, open, { back: '.rc-tabs [aria-label="More"]' });
  const shut = useRef(close);
  shut.current = close;
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && shut.current();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);
  return (
    <>
      <nav className="rc-tabs" aria-label="Main">
        {TABS.map(({ id, label, icon: Icon, covers }) => (
          <button
            key={id}
            type="button"
            aria-label={label}
            aria-current={covers.includes(props.page) ? "page" : undefined}
            aria-haspopup={id === "more" ? "dialog" : undefined}
            aria-expanded={id === "more" ? open : undefined}
            onClick={() => (id === "search" ? props.onSearch() : id === "more" ? setOpen(true) : props.onOpen(id))}
          >
            <Icon size={22} />
          </button>
        ))}
      </nav>
      {open && (
        <div className="rc-more-layer">
          <div className="rc-scrim" ref={scrim} onClick={() => close()} />
          <div className="rc-more" ref={sheet} role="dialog" aria-modal="true" aria-label="More">
            <span className="rc-grab" aria-hidden="true" />
            {props.pages.map((page) => {
              const Icon = page.icon;
              const locked = props.locked(page.id);
              return (
                <button
                  key={page.id}
                  type="button"
                  className="rc-more-row"
                  aria-current={props.page === page.id ? "page" : undefined}
                  onClick={() => close(() => (locked ? props.onLocked(page.id) : props.onOpen(page.id)))}
                >
                  <Icon size={20} aria-hidden="true" />
                  <span>{page.label}</span>
                  {locked && <CircleArrowUp size={16} aria-label="Add-on" />}
                  {props.counts[page.id] !== undefined && <span className="rc-count">{props.counts[page.id]}</span>}
                </button>
              );
            })}
            <hr />
            <button type="button" className="rc-more-row" onClick={() => close(props.onSettings)}>
              <Menu size={20} aria-hidden="true" />
              <span>Settings</span>
            </button>
            {/* the tab in the right edge would lie over a phone's words, so it is a row here */}
            <button
              type="button"
              className="rc-more-row"
              onClick={() => close(() => [...document.querySelectorAll<HTMLButtonElement>(".bffb-tab")].at(-1)?.click())}
            >
              <MessageSquareText size={20} aria-hidden="true" />
              <span>Give feedback</span>
            </button>
          </div>
        </div>
      )}
    </>
  );
}

/** Around the page's frame: the drawer it uncovers, the pill in its edge, the phone's tabs. */
export function LookFrame(props: LookProps) {
  const [drawer, setDrawer] = useState(false);
  const [edge, setEdge] = useState(() => window.innerWidth - 8);
  useLayoutEffect(() => dressLook(props.mode, props.colors, props.font), [props.mode, props.colors, props.font]);
  useEffect(() => {
    const open = () => setDrawer(true);
    window.addEventListener(OPEN_DRAWER, open);
    return () => window.removeEventListener(OPEN_DRAWER, open);
  }, []);
  // before the drawer asks for the focus: it cannot have it while it is still hidden
  useLayoutEffect(() => {
    const el = shell();
    if (el) el.dataset.rcDrawer = drawer ? "open" : "shut";
  }, [drawer]);
  useEffect(() => {
    if (!drawer) return undefined;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setDrawer(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [drawer]);
  // the page scrolls inside its frame now, not in the window: another page starts at its top
  useLayoutEffect(() => {
    document.querySelector(".content-scroll")?.scrollTo?.({ top: 0, behavior: "instant" });
  }, [props.page]);
  // the pill sits in the frame's right edge, wherever a panel has pushed it
  useEffect(() => {
    const main = document.querySelector<HTMLElement>(".main-panel");
    if (!main) return undefined;
    const watch = new ResizeObserver(() => setEdge(Math.round(main.getBoundingClientRect().right)));
    watch.observe(main);
    return () => watch.disconnect();
  }, []);
  const onState = useCallback((state: PillState) => {
    const el = shell();
    if (el) el.dataset.rcPill = state;
  }, []);
  const pill = SKY_OF[props.page] && !drawer ? props.page : null;
  const phone = usePhone();
  return (
    <>
      <Drawer {...props} open={drawer} onClose={() => setDrawer(false)} />
      <button
        type="button"
        className="rc-cover"
        aria-label="Close bookmarks"
        tabIndex={-1}
        aria-hidden={!drawer}
        onClick={() => setDrawer(false)}
      />
      <Pill items={PILL} current={pill} onPick={props.onOpen} edge={edge} onState={onState} />
      {phone && <Tabs {...props} />}
    </>
  );
}

/** Settings opens as a window over the page you were on. */
export function LookWindow({ onClose, children }: { onClose: () => void; children: ReactNode }) {
  const layer = useRef<HTMLDivElement>(null);
  const scrim = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  // the page behind the window is there to be seen, not to be read out or tabbed into
  useLayoutEffect(() => {
    const behind = [...(layer.current?.parentElement?.children ?? [])].filter(
      (el): el is HTMLElement =>
        el instanceof HTMLElement && el !== layer.current && !el.inert && !el.matches("[role='dialog'], [aria-modal]")
    );
    for (const el of behind) {
      el.inert = true;
      el.setAttribute("aria-hidden", "true");
    }
    return () => {
      for (const el of behind) {
        el.inert = false;
        el.removeAttribute("aria-hidden");
      }
    };
  }, []);
  const [leaving, setLeaving] = useState(false);
  useEffect(() => {
    const sheet = window.innerWidth < 768;
    play(scrim.current, [{ opacity: 0 }, { opacity: 1 }], { duration: 120 });
    play(
      box.current,
      sheet
        ? [{ transform: "translateY(100%)" }, { transform: "none" }]
        : [
            { opacity: 0, transform: "translateY(12px)" },
            { opacity: 1, transform: "none" }
          ],
      { duration: sheet ? 220 : 180, easing: EASE.out }
    );
  }, []);
  const close = useCallback(() => {
    if (leaving) return;
    if (still()) {
      onClose();
      return;
    }
    setLeaving(true);
    const sheet = window.innerWidth < 768;
    play(scrim.current, [{ opacity: 1 }, { opacity: 0 }], { duration: 120, fill: "forwards" });
    const a = play(
      box.current,
      sheet
        ? [{ transform: "none" }, { transform: "translateY(100%)" }]
        : [
            { opacity: 1, transform: "none" },
            { opacity: 0, transform: "translateY(6px)" }
          ],
      { duration: sheet ? 160 : 120, easing: EASE.in, fill: "forwards" }
    );
    if (a) a.finished.then(onClose, onClose);
    else onClose();
  }, [leaving, onClose]);
  useHoldFocus(box, true, { back: '.hs-rail-btn[aria-label="Settings"], .rc-tabs [aria-label="More"]' });
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && !document.querySelector(".pdx, .bfsel, .bfdate") && close();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [close]);
  return (
    <div className="rc-window-layer" ref={layer}>
      <div className="rc-scrim" ref={scrim} onClick={close} />
      <div
        className="rc-window"
        role="dialog"
        aria-modal="true"
        aria-label="Settings"
        ref={box}
        onClickCapture={(event) => {
          // the page's own X closes the window the window's way
          if ((event.target as HTMLElement).closest(".settings-close-button")) {
            event.stopPropagation();
            close();
          }
        }}
      >
        {children}
      </div>
    </div>
  );
}
