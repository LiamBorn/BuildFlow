/**
 * The card every page's work stands on, drawn once after the Month page: a stamp, what is shown and which part of it at the left,
 * one capsule of steps at the right; a line that says what you can do with it; and a foot with the colour key at the left and
 * Export at the right.
 */
import type { ReactNode } from "react";
import { ChevronDown, ChevronLeft, ChevronRight, Download } from "lucide-react";

export type BoardTone = "blue" | "green" | "amber" | "red" | "violet" | "gray" | "orange";

/** `stamp` is Month's small calendar leaf: a word over a number, today's date or how many there are. */
export function BoardHead({
  stamp,
  title,
  range,
  children
}: {
  stamp: [string, ReactNode];
  title: ReactNode;
  range: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="rc-bar">
      <span className="rc-stamp" aria-hidden="true">
        <span>{stamp[0]}</span>
        <b>{stamp[1]}</b>
      </span>
      <div className="rc-bar-says">
        <h2>{title}</h2>
        <p>{range}</p>
      </div>
      {children && <div className="rc-bar-does">{children}</div>}
    </div>
  );
}

/** Today, for the pages that are about days: Month's own stamp. */
export const todayStamp = (now = new Date()): [string, number] => [now.toLocaleDateString("en-US", { month: "short" }), now.getDate()];

/** The capsule at the right of the bar: a step back, where you are, a step on. */
export function Steps({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="rc-steps" role="group" aria-label={label}>
      {children}
    </div>
  );
}

/** One page of a list at a time; the middle one goes straight to any of them. */
export function Pages({ page, count, onPick }: { page: number; count: number; onPick: (page: number) => void }) {
  return (
    <Steps label="Pages">
      <button type="button" aria-label="Prev" title="Previous page" disabled={page <= 1} onClick={() => onPick(page - 1)}>
        <ChevronLeft size={16} />
      </button>
      <select aria-label="Page" value={page} disabled={count <= 1} onChange={(event) => onPick(Number(event.target.value))}>
        {Array.from({ length: count }, (_, i) => (
          <option key={i} value={i + 1}>
            Page {i + 1} of {count}
          </option>
        ))}
      </select>
      <button type="button" aria-label="Next" title="Next page" disabled={page >= count} onClick={() => onPick(page + 1)}>
        <ChevronRight size={16} />
      </button>
    </Steps>
  );
}

/** What a list is sorted by; pressing it turns the order round, as the headings do. */
export function SortedBy({ by, down, onTurn }: { by: string; down: boolean; onTurn: () => void }) {
  return (
    <Steps label="Order">
      <button type="button" className="is-word" onClick={onTurn}>
        Sort by {by}
        <ChevronDown size={14} style={{ transform: down ? "rotate(180deg)" : undefined }} />
      </button>
    </Steps>
  );
}

/** "1–25 of 132 · 2 selected" */
export function rangeOf({
  page,
  perPage,
  shown,
  total,
  selected
}: {
  page: number;
  perPage: number;
  shown: number;
  total: number;
  selected: number;
}) {
  const from = (page - 1) * perPage + 1;
  const part = shown === 0 ? "None" : `${from}–${Math.min(shown, page * perPage)}`;
  return `${part} of ${shown}${shown === total ? "" : ` · ${total} in all`}${selected ? ` · ${selected} selected` : ""}`;
}

/** The foot: what the colours mean, how many rows a page has, and Export. */
export function BoardFoot({
  legend,
  label,
  perPage,
  onExport
}: {
  legend: ReadonlyArray<readonly [BoardTone, string]>;
  label: string;
  perPage?: { value: number; label: string; onPick: (size: number) => void };
  onExport?: () => void;
}) {
  return (
    <div className="rc-foot">
      <ul className="rc-key" aria-label={label}>
        {legend.map(([tone, says]) => (
          <li key={says}>
            <i className={`tone-${tone}`} aria-hidden="true" />
            {says}
          </li>
        ))}
      </ul>
      {(perPage || onExport) && (
        <div className="rc-foot-does">
          {perPage && (
            <label className="hs-qf hs-perpage">
              <select value={perPage.value} onChange={(event) => perPage.onPick(Number(event.target.value))} aria-label={perPage.label}>
                {[10, 25, 50].map((size) => (
                  <option key={size} value={size}>
                    {size} per page
                  </option>
                ))}
              </select>
              <ChevronDown />
            </label>
          )}
          {onExport && (
            <button type="button" className="hs-btn" onClick={onExport}>
              <Download size={15} /> Export
            </button>
          )}
        </div>
      )}
    </div>
  );
}

/** What stands before a name: Month's dot, in the colour the foot explains. */
export const Dot = ({ tone }: { tone: BoardTone }) => <i className={`rc-dot tone-${tone}`} aria-hidden="true" />;

/** Two facts that belong together on one tile, the way a job on Month has its name over its project. */
export function Two({ first, second }: { first: ReactNode; second: ReactNode }) {
  return (
    <>
      <span className="rc-two">{first}</span>
      <span className="hs-row-sub">{second}</span>
    </>
  );
}
