/**
 * The history of changes: what the page "History" and a project's own history show. The server puts every line in words
 * (server/src/features/history/words.ts), so the page has nothing to work out and never sees an id or a column name.
 */

/** What a change is about, for the filter on the page. A line can be about more than one. */
export type HistoryKind = "schedule" | "crews" | "money" | "people" | "time" | "settings";

export const HISTORY_KINDS: ReadonlyArray<{ id: HistoryKind; label: string }> = [
  { id: "schedule", label: "Projects and schedule" },
  { id: "crews", label: "Crews and materials" },
  { id: "money", label: "Money" },
  { id: "time", label: "Time cards" },
  { id: "people", label: "People" },
  { id: "settings", label: "Settings" }
];

export const isHistoryKind = (value: unknown): value is HistoryKind => HISTORY_KINDS.some((kind) => kind.id === value);

/** How much is kept. A full history makes every save a little slower, so the oldest lines fall off. */
export const HISTORY_LIMITS = { lines: 3000, days: 365 } as const;

export type HistoryChange = {
  /** "Finish", "Contract value" */
  label: string;
  /** Empty when there was nothing, or when the value isn't kept. */
  before: string;
  after: string;
};

export type HistoryUndo =
  /** The button is there. */
  | { state: "can" }
  /** It was undone already. */
  | { state: "done"; by: string; at: string }
  /** It can't be, and why, in a sentence. `rights`: somebody else could. */
  | { state: "cannot"; why: string; rights?: boolean };

export type HistoryLine = {
  id: number;
  at: string;
  /** Null when BuildFlow did it by itself. */
  by: { id: string; name: string } | null;
  /** Done from BuildFlow for Mac. */
  fromMac?: boolean;
  /** "Moved Mainline milling from Tue, Jan 5 to Thu, Jan 7" */
  title: string;
  project: { id: string; name: string } | null;
  changes: HistoryChange[];
  /** What went along with it: "3 bookings moved too" */
  also: string[];
  kinds: HistoryKind[];
  undo: HistoryUndo;
};

export type HistoryPage = {
  lines: HistoryLine[];
  /** Ask for the lines before this one; null when these are the last. */
  next: number | null;
  /** Everybody who is in the history, for the filter. BuildFlow itself has the id "buildflow". */
  people: Array<{ id: string; name: string }>;
  /** Whether this person could undo anything at all: a Member mostly can't, and is told so once. */
  mayUndo: boolean;
};

export const HISTORY_ITSELF = { id: "buildflow", name: "BuildFlow" } as const;
