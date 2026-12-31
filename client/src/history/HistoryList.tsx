/**
 * The lines of the history, newest first, day by day: who changed what and when, with the value before and after, and Undo.
 * Used in Settings › History (settings/HistoryPane.tsx) and on a project (ProjectHistory.tsx). The server decides what a person
 * gets to see and whether something can be undone; when it can't, it also says why.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowRight, CircleHelp, Undo2 } from "lucide-react";
import { HISTORY_ITSELF, type HistoryChange, type HistoryLine, type HistoryPage } from "@buildflow/shared";
import { apiRequest } from "../api";
import { saving } from "../look/save";
import "./history.css";

/** "Today", "Yesterday", "Tue, Jan 5", and with the year when it is another one. */
export function dayLabel(iso: string, now = new Date()): string {
  const day = new Date(iso);
  const start = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  const ago = Math.round((start(now) - start(day)) / 86_400_000);
  if (ago === 0) return "Today";
  if (ago === 1) return "Yesterday";
  return new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    ...(day.getFullYear() === now.getFullYear() ? {} : { year: "numeric" })
  }).format(day);
}
const clock = (iso: string) => new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit" }).format(new Date(iso));

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word[0].toUpperCase())
    .filter((_, at, all) => at === 0 || at === all.length - 1)
    .join("");

/** What the title already says with both values isn't said a second time. */
const saidAlready = (title: string, { before, after }: HistoryChange) => title.includes(before) && title.includes(after);

function Change({ label, before, after }: HistoryChange) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>
        {before}
        {before && after && <ArrowRight aria-label="to" />}
        {after}
      </dd>
    </div>
  );
}

function Line({
  line,
  isNew,
  mayUndo,
  busy,
  locked,
  showProject,
  onUndo
}: {
  line: HistoryLine;
  isNew: boolean;
  mayUndo: boolean;
  busy: boolean;
  locked: boolean;
  showProject: boolean;
  onUndo: () => void;
}) {
  const [asked, setAsked] = useState(false);
  const { undo, title } = line;
  const who = line.by?.name ?? HISTORY_ITSELF.name;
  const changes = line.changes.filter((change) => !saidAlready(title, change));
  const isUndo = /^(Undid|Did) "/.test(title);
  // for somebody who can't undo anything it is said once, above the list
  const why = undo.state === "cannot" && (mayUndo || !undo.rights) ? undo.why : "";
  return (
    <li className={`hist-line${undo.state === "done" ? " is-undone" : ""}${isNew ? " is-new" : ""}`} data-line={line.id} tabIndex={-1}>
      <span className={`hist-who${isUndo ? " is-undo" : ""}`} aria-hidden="true">
        {isUndo ? <Undo2 size={16} /> : line.by ? initials(who) : "BF"}
      </span>
      <div className="hist-what">
        <strong>{title}</strong>
        <p>
          {who}
          {line.fromMac ? ", on the Mac" : ""}, <time dateTime={line.at}>{clock(line.at)}</time>
          {showProject && line.project ? ` · ${line.project.name}` : ""}
          {undo.state === "done" ? ` · Undone by ${undo.by}` : ""}
        </p>
        {changes.length > 0 && (
          <dl>
            {changes.map((change) => (
              <Change key={change.label} {...change} />
            ))}
          </dl>
        )}
        {line.also.length > 0 && <p>{line.also.join(" · ")}</p>}
        {asked && why && (
          <p className="hist-why" id={`hist-why-${line.id}`}>
            {why}
          </p>
        )}
      </div>
      <div className="hist-do">
        {undo.state === "can" && (
          <button type="button" className="hist-button" aria-label={`Undo: ${title}`} disabled={locked} onClick={onUndo} {...saving(busy)}>
            <Undo2 size={14} aria-hidden="true" />
            <span>Undo</span>
          </button>
        )}
        {undo.state === "done" && <span className="hist-undone">Undone</span>}
        {why && (
          <button
            type="button"
            className="hist-ask"
            aria-label={`Why can't this be undone? ${title}`}
            aria-expanded={asked}
            aria-controls={asked ? `hist-why-${line.id}` : undefined}
            onClick={() => setAsked(!asked)}
          >
            <CircleHelp size={17} aria-hidden="true" />
          </button>
        )}
      </div>
    </li>
  );
}

export type HistoryListProps = {
  /** Where the lines come from, with what is being looked for: "/api/history?person=…". */
  url: string;
  showProject?: boolean;
  /** Said when there is nothing. */
  empty: string;
  /** After an Undo: the rest of the page shows the old values again. */
  onUndone: () => Promise<void> | void;
  onPage?: (page: HistoryPage) => void;
};

export function HistoryList({ url, showProject = false, empty, onUndone, onPage }: HistoryListProps) {
  const [page, setPage] = useState<HistoryPage | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState<number | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [newest, setNewest] = useState<number | null>(null);
  const list = useRef<HTMLDivElement>(null);
  /** The list asked for last: an answer to an older question is thrown away. */
  const asked = useRef("");
  const tell = useRef(onPage);
  useEffect(() => {
    tell.current = onPage;
  });

  const read = useCallback(
    async (atLeast = 0) => {
      asked.current = url;
      const more = (before: number) => `${url}${url.includes("?") ? "&" : "?"}before=${before}`;
      try {
        let got = await apiRequest<HistoryPage>(url);
        if (!Array.isArray(got?.lines)) throw new Error("The history couldn't be loaded.");
        while (got.next !== null && got.lines.length < atLeast) {
          const next = await apiRequest<HistoryPage>(more(got.next));
          got = { ...next, lines: [...got.lines, ...next.lines] };
        }
        if (asked.current !== url) return null;
        setPage(got);
        setError("");
        tell.current?.(got);
        return got;
      } catch (problem) {
        if (asked.current === url) setError(problem instanceof Error ? problem.message : "The history couldn't be loaded.");
        return null;
      }
    },
    [url]
  );
  useEffect(() => {
    void read();
    return () => {
      asked.current = "";
    };
  }, [read]);

  const showMore = async () => {
    if (!page?.next) return;
    setLoadingMore(true);
    const had = page.lines.length;
    const got = await read(had + 1);
    setLoadingMore(false);
    // whoever goes by keyboard goes on with the first of the new ones
    const first = got?.lines[had];
    if (first) requestAnimationFrame(() => list.current?.querySelector<HTMLElement>(`[data-line="${first.id}"]`)?.focus());
  };

  const undo = async (line: HistoryLine) => {
    setBusy(line.id);
    setError("");
    setNotice("");
    try {
      await apiRequest(`/api/history/${line.id}/undo`, { method: "POST", body: "{}" });
      const got = await read(page?.lines.length);
      setNewest(got?.lines[0]?.id ?? null);
      setNotice(`Undone: ${line.title}`);
      await onUndone();
    } catch (problem) {
      await read(page?.lines.length);
      setError(problem instanceof Error ? problem.message : "That couldn't be undone.");
    } finally {
      setBusy(null);
    }
    // the button that was pressed is gone: stay on its line
    requestAnimationFrame(() => list.current?.querySelector<HTMLElement>(`[data-line="${line.id}"]`)?.focus({ preventScroll: true }));
  };

  const days: Array<{ day: string; lines: HistoryLine[] }> = [];
  for (const line of page?.lines ?? []) {
    const day = dayLabel(line.at);
    if (days[days.length - 1]?.day !== day) days.push({ day, lines: [] });
    days[days.length - 1].lines.push(line);
  }

  return (
    <div className="hist" aria-busy={page === null && !error} ref={list}>
      {error && (
        <p className="hist-say" role="alert">
          {error}{" "}
          {page === null && (
            <button type="button" className="hist-button" onClick={() => void read()}>
              Try again
            </button>
          )}
        </p>
      )}
      <p className="hist-listen" role="status">
        {notice}
      </p>
      {page && !page.mayUndo && page.lines.length > 0 && <p className="hist-say">The Workspace Owner and Admins can undo changes here.</p>}
      {page === null && !error && <p className="hist-say">Loading the history…</p>}
      {page?.lines.length === 0 && <p className="hist-say">{empty}</p>}
      {days.length > 0 && (
        <div className="hist-days">
          {days.map(({ day, lines }) => (
            <section className="hist-day" key={day} aria-label={day}>
              <h3>{day}</h3>
              <ul>
                {lines.map((line) => (
                  <Line
                    key={line.id}
                    line={line}
                    isNew={line.id === newest}
                    mayUndo={page?.mayUndo ?? false}
                    busy={busy === line.id}
                    locked={busy !== null}
                    showProject={showProject}
                    onUndo={() => void undo(line)}
                  />
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
      {page?.next != null && (
        <button type="button" className="hist-button hist-more" disabled={loadingMore} onClick={() => void showMore()}>
          {loadingMore ? "Loading…" : "Show older changes"}
        </button>
      )}
    </div>
  );
}
