/**
 * Making a line of what the triggers saw (catch.ts), at every save.
 *
 * One request is one line, however many rows it changed and however often it saved: moving a job with its nine bookings is one thing
 * somebody did. A line keeps short values and the names things had at the time, so it still reads right when the job is long gone.
 *
 * Every save writes the whole file again, so a line is small and there are only so many of them: HISTORY_LIMITS (shared), and MAX_*
 * below. What is too much for one line is counted ("120 jobs") instead of listed.
 */
import type { Database } from "sql.js";
import { HISTORY_LIMITS, type HistoryKind } from "@buildflow/shared";
import { DEMO_ORG_ID } from "../../database.js";
import { forgetSeen, readSeen, somethingWasSeen, type Seen, type Value, type Values } from "./catch.js";
import { cleanText } from "./clean.js";
import { CREW_MIX, IN_THE_MAIN_FILE, WATCHED, columnOf, type How } from "./decided.js";
import { newAct, whoActs, type Who } from "./who.js";

/** What of the store this needs: reading and writing rows, not saving. */
export type Rows = {
  all: <T>(sql: string, params?: Value[]) => T[];
  get: <T>(sql: string, params?: Value[]) => T | undefined;
  run: (sql: string, params?: Value[]) => void;
};

/** One row that was added ("i"), changed ("u") or deleted ("d"). */
export type Part = {
  t: string;
  o: "i" | "u" | "d";
  i: string;
  /** What it is called. */
  s?: string;
  /** The project it belongs to, and the one before when that changed. */
  p?: string[];
  /** The values: of an added or deleted row all of them, of a changed one those that changed, before and after. */
  c: Record<string, Value | [Value, Value]>;
  /** Of a changed row without a name: which one it is. */
  k?: Values;
  /** The columns whose old value isn't here in full. */
  x?: string[];
};

export type What = {
  p: Part[];
  /** The names behind the ids in the parts. */
  n: Record<string, string>;
  /** What was only counted: "<table>|<i, u or d>|<project>". "b" is a job whose baseline was set. */
  m?: Record<string, number>;
  /** Something that isn't a row in a table: noteInHistory. */
  e?: { kind: HistoryKind; said: string; detail?: string; p?: string };
  /** This was an Undo of a line that said this. */
  u?: { said: string; again?: 1 };
};

export type LineRow = {
  id: number;
  act: string;
  /** "" for the workspace this file belongs to. In the main file, another one's: waiting to be handed over. */
  org: string;
  at: number;
  /** "" when BuildFlow did it by itself. */
  byId: string;
  byName: string;
  via: string;
  what: string;
  undoOf: number | null;
  undoneBy: number | null;
};

const MAX_PARTS = 40;
const MAX_LENGTH = 9000;
/** Kept of a value nobody typed (the dates a suggestion was made of), so that a deleted row can be put back. */
const MAX_KEPT = 4000;
/** All lines together, in characters. A workspace that always changes a lot at once has fewer lines instead of a bigger file. */
const MAX_TOTAL = 2_000_000;
/** Lines in the main file that wait for their workspace to be opened. */
const MAX_WAITING = 500;
const DAY = 24 * 60 * 60 * 1000;

const BEHIND_AN_ID: Partial<Record<How, string>> = { person: "users", crew: "crews", job: "jobs", project: "projects" };

const howOf = (table: string, name: string): How | undefined => {
  const column = columnOf(table, name);
  return column && (column.is === "shown" || column.is === "kept") ? column.how : undefined;
};

/* ── from rows to parts ───────────────────────────────────────────────────── */

/** A row before and after. Null: it wasn't there. A row that only changed can have just some of its columns here. */
type Change = { t: string; i: string; before: Values | null; after: Values | null; x: string[] };

/** The same row changed again: from what it was first to what it is last. */
function together(first: Change, then: Change): Change | null {
  const before = first.before ? { ...then.before, ...first.before } : null;
  const after = then.after ? { ...first.after, ...then.after } : null;
  if (!before && !after) return null;
  if (after) for (const name of Object.keys(after)) if (howOf(first.t, name) === "changed" && first.after?.[name] === 1) after[name] = 1;
  return { t: first.t, i: first.i, before, after, x: [...new Set([...first.x, ...then.x])] };
}

function addUp(changes: Change[]): Change[] {
  const rows = new Map<string, Change>();
  for (const change of changes) {
    const key = `${change.t}\u0000${change.i}`;
    const earlier = rows.get(key);
    const now = earlier ? together(earlier, change) : change;
    if (now) rows.set(key, now);
    else rows.delete(key);
  }
  return [...rows.values()];
}

type RoleRow = { crewId: string; category: string; role: string; count: number };
const mixOf = (rows: Iterable<RoleRow>): string =>
  JSON.stringify(
    [...rows]
      .map((row) => [row.category, cleanText(row.role, 80).text, row.count] as const)
      .sort((a, b) => `${a[0]} ${a[1]}`.localeCompare(`${b[0]} ${b[1]}`))
  );

/** How a crew is made up is several rows that are deleted and written anew at every save of the crew: told as one value of the crew. */
function crewMixes(store: Rows, seen: Seen[]): Change[] {
  const rows = seen.filter((one) => one.t === "crew_role_counts");
  const crews = [...new Set(rows.flatMap((one) => [one.o?.crewId, one.n?.crewId]).filter((id): id is string => typeof id === "string"))];
  return crews.flatMap((crewId) => {
    const now = new Map(
      store
        .all<RoleRow & { id: string }>("SELECT * FROM crew_role_counts WHERE crewId = ?", [crewId])
        .map((row) => [row.id, row as RoleRow])
    );
    const before = new Map(now);
    for (const one of [...rows].reverse()) {
      if ((one.o?.crewId ?? one.n?.crewId) !== crewId) continue;
      if (one.o) before.set(one.id, one.o as unknown as RoleRow);
      else before.delete(one.id);
    }
    const [was, is] = [mixOf(before.values()), mixOf(now.values())];
    return was === is ? [] : [{ t: "crews", i: crewId, before: { [CREW_MIX]: was }, after: { [CREW_MIX]: is }, x: [] }];
  });
}

function changesOf(store: Rows, seen: Seen[]): Change[] {
  const rows = addUp(
    seen.filter((one) => one.t !== "crew_role_counts").map((one) => ({ t: one.t, i: one.id, before: one.o, after: one.n, x: [] }))
  );
  for (const mix of crewMixes(store, seen)) {
    const crew = rows.find((row) => row.t === "crews" && row.i === mix.i);
    if (!crew) rows.push(mix);
    else {
      if (crew.before) crew.before = { ...crew.before, ...mix.before };
      if (crew.after) crew.after = { ...crew.after, ...mix.after };
    }
  }
  return rows;
}

const fromPart = (part: Part): Change => {
  const both = Object.entries(part.c);
  if (part.o === "i") return { t: part.t, i: part.i, before: null, after: Object.fromEntries(both) as Values, x: [] };
  if (part.o === "d") return { t: part.t, i: part.i, before: Object.fromEntries(both) as Values, after: null, x: part.x ?? [] };
  const pairs = both as Array<[string, [Value, Value]]>;
  // where it is belongs to it as well: the project's own history is made of that
  const where = WATCHED[part.t]?.project;
  const at: Values = where && where !== "self" && "column" in where && part.p ? { [where.column]: part.p[0] } : {};
  return {
    t: part.t,
    i: part.i,
    before: { ...at, ...part.k, ...Object.fromEntries(pairs.map(([name, [was]]) => [name, was])) },
    after: { ...at, ...part.k, ...Object.fromEntries(pairs.map(([name, [, is]]) => [name, is])) },
    x: part.x ?? []
  };
};

/** A value as the history keeps it: short, and without links and codes. */
function fit(table: string, name: string, value: Value): { value: Value; whole: boolean } {
  if (typeof value !== "string") return { value, whole: true };
  const column = columnOf(table, name);
  if (column?.is === "gone") return value.length > MAX_KEPT ? { value: null, whole: false } : { value, whole: true };
  if (name === CREW_MIX) return { value, whole: true }; // cleaned where it was made
  // which job, crew or person: an id of the program's own, not something somebody typed
  if (/Id$|^assignedTo$/.test(name) && /^[\w-]{1,80}$/.test(value)) return { value, whole: true };
  if (table === "workspace_settings" && name === "value" && /^[[{]/.test(value)) return fitJson(value);
  const { text, whole } = cleanText(value);
  return { value: text, whole };
}

/** The working days and holidays: the names of the holidays were typed by somebody. */
function fitJson(value: string): { value: Value; whole: boolean } {
  let whole = value.length <= MAX_KEPT;
  if (!whole) return { value: null, whole };
  const clean = (one: unknown): unknown => {
    if (typeof one === "string") {
      const { text, whole: all } = cleanText(one, 80);
      whole = whole && all;
      return text;
    }
    if (Array.isArray(one)) return one.map(clean);
    if (one && typeof one === "object") return Object.fromEntries(Object.entries(one).map(([key, inner]) => [key, clean(inner)]));
    return one;
  };
  try {
    return { value: JSON.stringify(clean(JSON.parse(value))), whole };
  } catch {
    return { value: null, whole: false };
  }
}

/** A value of a row as it is now, in the form a line has it in: for comparing the two. */
export function valueAsKept(store: Rows, table: string, id: string, row: Values, name: string): Value {
  if (table === "crews" && name === CREW_MIX) {
    return mixOf(store.all<RoleRow>("SELECT * FROM crew_role_counts WHERE crewId = ?", [id]));
  }
  const value = row[name] ?? null;
  if (howOf(table, name) === "changed") return null;
  if (howOf(table, name) === "count") return typeof value === "string" ? (JSON.parse(value) as unknown[]).length : 0;
  return fit(table, name, value).value;
}

/** The names of things, from what just changed or else from the tables. */
class Names {
  private readonly found = new Map<string, string>();

  constructor(
    private readonly store: Rows,
    private readonly changes: Change[],
    known: Record<string, string>
  ) {
    for (const [id, name] of Object.entries(known)) this.found.set(id, name);
    for (const { t, i, before, after } of changes) {
      const column = WATCHED[t]?.name;
      const name = column ? (after?.[column] ?? before?.[column]) : undefined;
      if (typeof name === "string" && name) this.found.set(i, cleanText(name, 120).text);
    }
  }

  of(table: string, id: string): string | undefined {
    const known = this.found.get(id);
    if (known !== undefined) return known;
    const column = WATCHED[table]?.name;
    if (!column) return undefined;
    const row = this.store.get<{ name: Value }>(`SELECT "${column}" AS name FROM ${table} WHERE "${WATCHED[table].key ?? "id"}" = ?`, [id]);
    if (typeof row?.name !== "string" || !row.name) return undefined;
    const name = cleanText(row.name, 120).text;
    this.found.set(id, name);
    return name;
  }

  projectOfJob(id: string): string | undefined {
    const change = this.changes.find((one) => one.t === "jobs" && one.i === id);
    const here = change?.after?.projectId ?? change?.before?.projectId;
    if (typeof here === "string") return here;
    return this.store.get<{ projectId: string }>("SELECT projectId FROM jobs WHERE id = ?", [id])?.projectId;
  }
}

function projectsOf(change: Change, names: Names): string[] {
  const where = WATCHED[change.t]?.project;
  if (!where) return [];
  if (where === "self") return [change.i];
  const ids = [change.after, change.before].map((values) => {
    if (!values) return undefined;
    if ("job" in where) {
      const job = values[where.job];
      return typeof job === "string" ? names.projectOfJob(job) : undefined;
    }
    const id = values[where.column];
    return typeof id === "string" && id ? id : undefined;
  });
  return [...new Set(ids.filter((id): id is string => Boolean(id)))];
}

const isTracked = (table: string, name: string) => {
  const is = columnOf(table, name)?.is;
  return is === "shown" || is === "kept";
};

function partOf(change: Change, names: Names): Part | null {
  const { t, i, before, after } = change;
  const watched = WATCHED[t];
  if (!watched) return null;
  const o = !before ? "i" : !after ? "d" : "u";
  const part: Part = { t, o, i, c: {} };
  const notWhole = new Set(change.x);
  if (o === "u") {
    for (const name of Object.keys(after!)) {
      if (!isTracked(t, name)) continue;
      const [was, is] = [before![name] ?? null, after![name] ?? null];
      if (was === is) continue;
      const [a, b] = [fit(t, name, was), fit(t, name, is)];
      if (!a.whole) notWhole.add(name);
      part.c[name] = [a.value, b.value];
    }
    if (Object.keys(part.c).length === 0) return null;
    if (watched.about) part.k = Object.fromEntries(watched.about.filter((name) => name in after!).map((name) => [name, after![name]]));
  } else {
    for (const [name, value] of Object.entries((after ?? before)!)) {
      if (value === null) continue;
      const kept = fit(t, name, value);
      if (!kept.whole) notWhole.add(name);
      if (kept.value !== null) part.c[name] = kept.value;
    }
  }
  if (o !== "i" && notWhole.size > 0) part.x = [...notWhole];
  const projects = projectsOf(change, names);
  if (projects.length > 0) part.p = projects;
  const name = names.of(t, i);
  if (name && watched.name) part.s = name;
  return part;
}

/* ── what isn't worth writing down ────────────────────────────────────────── */

const pair = (part: Part, name: string): [Value, Value] | undefined => {
  const value = part.c[name];
  return Array.isArray(value) ? value : undefined;
};

function isWorthKeeping(part: Part, who: Who): boolean {
  if (who.itself && WATCHED[part.t].ownWorkIsQuiet) return false;
  // somebody who joins is told by their sign-in; their row among the people comes with it
  if (part.t === "users" && part.o === "i" && part.c.accountId && !part.c.isSample) return false;
  // a forecast that is read again finds, moves and clears bad weather all day: only the first time is news, and what people decide
  if (part.t === "weather_conflicts" && part.o === "u") return !["open", "cleared"].includes(String(pair(part, "status")?.[1] ?? "open"));
  return true;
}

/** Whether anybody could see from a part that something happened. If none of them says anything, there is no line. */
function saysSomething(part: Part): boolean {
  if (part.o !== "u") return true;
  if (part.t === "workspace_settings") return true;
  const tells: Record<string, string[]> = {
    users: ["removedAt"],
    invites: ["sentAt", "acceptedAt"],
    schedule_variances: ["status"],
    weather_conflicts: ["status"],
    phases: [],
    jobs: ["baselineStart", "baselineEnd"]
  };
  return Object.keys(part.c).some((name) => columnOf(part.t, name)?.is === "shown" || tells[part.t]?.includes(name));
}

/* ── small enough ─────────────────────────────────────────────────────────── */

const RANK: Record<string, number> = {
  workspace_settings: 0,
  orgs: 0,
  accounts: 0,
  users: 1,
  invites: 1,
  projects: 1,
  crews: 2,
  equipment: 2,
  materials: 3,
  jobs: 3,
  assignments: 6
};
const rank = (part: Part) => RANK[part.t] ?? 5;

const isBaseline = (part: Part) =>
  part.t === "jobs" && part.o === "u" && Object.keys(part.c).every((name) => name === "baselineStart" || name === "baselineEnd");

function count(what: What, part: Part): void {
  const key = `${part.t}|${isBaseline(part) ? "b" : part.o}|${part.p?.[0] ?? ""}`;
  what.m = { ...what.m, [key]: (what.m?.[key] ?? 0) + 1 };
}

/** Counts what is too much to list. */
function makeSmall(what: What): void {
  const keep = (stays: (part: Part) => boolean) => {
    const parts = what.p;
    what.p = parts.filter(stays);
    for (const part of parts) if (!what.p.includes(part)) count(what, part);
  };
  keep((part) => !isBaseline(part));
  // a workspace that is filled or set up, or empty again: that is the one thing that happened
  const filled = what.p.some((part) => part.t === "workspace_settings" && (part.i === "sampleData" || part.i === "onboardingCompletedAt"));
  if (filled) keep((part) => rank(part) === 0);
  // a deleted project can't be put back, so what went with it needn't be kept
  for (const project of what.p.filter((part) => part.t === "projects" && part.o === "d")) {
    keep((part) => part === project || !part.p?.includes(project.i));
    project.c = { name: project.c.name ?? "" };
    delete project.x;
  }
  if (what.p.length > MAX_PARTS || JSON.stringify(what).length > MAX_LENGTH) {
    const first = new Set([...what.p].sort((a, b) => rank(a) - rank(b)).slice(0, 8));
    keep((part) => first.has(part));
    if (JSON.stringify(what).length > MAX_LENGTH) {
      for (const part of what.p) {
        const shorter = (value: Value) => (typeof value === "string" && value.length > 80 ? `${value.slice(0, 79)}…` : value);
        for (const [name, value] of Object.entries(part.c))
          part.c[name] = Array.isArray(value) ? [shorter(value[0]), shorter(value[1])] : shorter(value);
        part.x = Object.keys(part.c);
      }
    }
  }
}

/** The names that belong to the ids that are still in it. */
function nameThem(what: What, names: Names): void {
  const known: Record<string, string> = {};
  const add = (table: string, id: unknown) => {
    if (typeof id !== "string" || !id || known[id]) return;
    const name = names.of(table, id);
    if (name) known[id] = name;
  };
  for (const part of what.p) {
    for (const id of part.p ?? []) add("projects", id);
    for (const [name, value] of [...Object.entries(part.c), ...Object.entries(part.k ?? {})]) {
      const table = BEHIND_AN_ID[howOf(part.t, name) ?? "text"];
      if (table) for (const id of Array.isArray(value) ? value : [value]) add(table, id);
    }
  }
  for (const key of Object.keys(what.m ?? {})) add("projects", key.split("|")[2]);
  add("projects", what.e?.p);
  what.n = known;
}

/* ── the lines ────────────────────────────────────────────────────────────── */

type NewLine = Pick<LineRow, "act" | "org" | "at" | "byId" | "byName" | "via" | "undoOf"> & { what: What };

/** Workspaces with lines waiting in the main file. After a restart it is empty; reading the history looks for itself. */
const waiting = new Set<string>();
export const hasLinesWaiting = (orgId: string) => waiting.has(orgId);

const lastId = (store: Rows) => store.get<{ id: number | null }>("SELECT MAX(id) AS id FROM history")?.id ?? 0;

/** Writes a line, or adds it to the one this request already has. */
function addLine(store: Rows, line: NewLine, changes: Change[] = []): void {
  const last = lastId(store);
  const same = store.get<LineRow>("SELECT * FROM history WHERE act = ? AND org = ? AND id > ? ORDER BY id DESC LIMIT 1", [
    line.act,
    line.org,
    last - 200
  ]);
  let what = line.what;
  if (same) {
    const had = JSON.parse(same.what) as What;
    const all = addUp([...had.p, ...what.p].map(fromPart));
    const names = new Names(store, [...changes, ...all], { ...had.n, ...what.n });
    what = {
      p: all.map((change) => partOf(change, names)).filter((part): part is Part => part !== null),
      n: {},
      m: had.m,
      e: had.e ?? what.e,
      u: had.u ?? what.u
    };
    for (const [key, many] of Object.entries(line.what.m ?? {})) what.m = { ...what.m, [key]: (what.m?.[key] ?? 0) + many };
    makeSmall(what);
    nameThem(what, names);
  }
  if (!what.e && !what.m && !what.p.some(saysSomething)) {
    if (same) store.run("DELETE FROM history WHERE id = ?", [same.id]);
    return;
  }
  const text = JSON.stringify(what);
  let id: number;
  if (same) {
    id = same.id;
    const known = same.byId ? same : line;
    store.run("UPDATE history SET what = ?, byId = ?, byName = ? WHERE id = ?", [text, known.byId, known.byName, id]);
  } else {
    id = last + 1;
    store.run(
      "INSERT INTO history (id, act, org, at, byId, byName, via, what, undoOf, undoneBy) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NULL)",
      [id, line.act, line.org, line.at, line.byId, line.byName, line.via, text, line.undoOf]
    );
  }
  if (line.org === "" && line.undoOf !== null) {
    // what was undone says so; and undoing an Undo makes the first change count again
    const undone = store.get<{ undoOf: number | null }>("SELECT undoOf FROM history WHERE id = ?", [line.undoOf]);
    store.run("UPDATE history SET undoneBy = ? WHERE id = ?", [id, line.undoOf]);
    if (undone?.undoOf) store.run("UPDATE history SET undoneBy = NULL WHERE id = ?", [undone.undoOf]);
  }
  if (line.org !== "") waiting.add(line.org);
  letOldOnesGo(store, id, line);
}

function letOldOnesGo(store: Rows, id: number, line: NewLine): void {
  store.run("DELETE FROM history WHERE id <= ?", [id - HISTORY_LIMITS.lines]);
  store.run("DELETE FROM history WHERE id IN (SELECT id FROM history ORDER BY id LIMIT 20) AND at < ?", [
    line.at - HISTORY_LIMITS.days * DAY
  ]);
  if (line.org !== "") store.run("DELETE FROM history WHERE org <> '' AND id <= ?", [id - MAX_WAITING]);
  if (id % 50 !== 0) return;
  const size = () => store.get<{ size: number | null }>("SELECT SUM(LENGTH(what)) AS size FROM history")?.size ?? 0;
  while (size() > MAX_TOTAL) store.run("DELETE FROM history WHERE id IN (SELECT id FROM history ORDER BY id LIMIT 100)");
}

/** The workspace a change belongs to: "" for the one this file is of. */
function workspaceOf(change: Change, who: Who): string {
  const column = IN_THE_MAIN_FILE[change.t];
  if (!column) return "";
  const own = column === "id" ? change.i : String(change.after?.[column] ?? change.before?.[column] ?? "");
  // somebody with several workspaces changes their name or access in the one they are in
  const org = change.t === "accounts" && change.before && change.after ? who.org || own : own;
  return org === DEMO_ORG_ID ? "" : org;
}

function writeLines(store: Rows, seen: Seen[], who: Who, at: number): void {
  const changes = changesOf(store, seen);
  // somebody who signs up, or accepts an invite, has no login yet when it starts: it is them
  const joined = changes.find((change) => change.t === "accounts" && !change.before);
  if (joined && !who.id) {
    who.id = joined.i;
    who.name = String(joined.after?.name ?? "");
    who.itself = false;
  }
  const names = new Names(store, changes, {});
  const lines = new Map<string, What>();
  for (const change of changes) {
    const part = partOf(change, names);
    if (!part || !isWorthKeeping(part, who)) continue;
    const org = workspaceOf(change, who);
    const what = lines.get(org) ?? { p: [], n: {} };
    what.p.push(part);
    lines.set(org, what);
  }
  for (const [org, what] of lines) {
    if (org !== "" && what.p.some((part) => part.t === "orgs" && part.o === "d")) {
      store.run("DELETE FROM history WHERE org = ?", [org]);
      continue;
    }
    // a newer suggestion takes the place of the last one: the new one tells it
    what.p = what.p.filter((part) => !(part.t === "schedule_variances" && pair(part, "status")?.[1] === "superseded"));
    if (what.p.length === 0) continue;
    if (who.undo) what.u = { said: who.undo.said, ...(who.undo.again ? { again: 1 as const } : {}) };
    makeSmall(what);
    nameThem(what, names);
    addLine(
      store,
      {
        act: who.act,
        org,
        at,
        byId: who.itself ? "" : who.id,
        byName: who.itself ? "" : who.name,
        via: who.fromMac ? "mac" : "",
        undoOf: who.undo?.of ?? null,
        what
      },
      changes
    );
  }
}

/**
 * Called by the store right before it writes the file (save, database.ts). It never fails a save: what a person did is worth more than
 * the note about it.
 */
export function recordHistory(store: Rows, db: Database): void {
  let many = 0;
  try {
    if (!somethingWasSeen(db)) return;
    db.exec("SAVEPOINT history_line");
    try {
      const seen = readSeen(db);
      many = seen.length;
      writeLines(store, seen, whoActs(), Date.now());
      db.exec("RELEASE history_line");
    } catch (error) {
      db.exec("ROLLBACK TO history_line; RELEASE history_line");
      throw error;
    }
  } catch (error) {
    console.error("[history] a change couldn't be written down:", error instanceof Error ? error.message : error);
  }
  try {
    forgetSeen(db);
    // a big import leaves a megabyte of room that every later save would write along
    if (many > 1000) db.exec("VACUUM");
  } catch (error) {
    console.error("[history] couldn't tidy up:", error instanceof Error ? error.message : error);
  }
}

/** What the main file has noted about a workspace (its people, its invites, its name) goes into that workspace's own file. */
export function handOver(main: Store, own: Store, orgId: string): void {
  if (main === own || orgId === DEMO_ORG_ID) return;
  const lines = main.all<LineRow>("SELECT * FROM history WHERE org = ? ORDER BY id", [orgId]);
  waiting.delete(orgId);
  if (lines.length === 0) return;
  own.transaction(() => {
    for (const { act, at, byId, byName, via, undoOf, what } of lines)
      addLine(own, { act, org: "", at, byId, byName, via, undoOf, what: JSON.parse(what) as What });
  });
  main.transaction(() => main.run("DELETE FROM history WHERE org = ? AND id <= ?", [orgId, lines[lines.length - 1].id]));
}

export type Store = Rows & { transaction: <T>(work: () => T) => T };

export type HistoryEvent = {
  kind: HistoryKind;
  /** What happened, as a line in the history: "Signed in on a new device". Past tense, without who. */
  said: string;
  /** A second, quieter line: "Chrome on a Mac". */
  detail?: string;
  /** Shows it on that project as well. */
  projectId?: string;
  /** Whose workspace, when it is written into the main file (mainStore), as everything about logins is. */
  orgId?: string;
  /** Who, when it isn't the person whose request this is. "buildflow" when nobody did it. */
  who?: { id: string; name: string } | "buildflow";
  at?: number;
};

/**
 * For something that isn't a row in a table: a sign-in, a text that was sent. One call, one line.
 *
 * Links, codes and passwords are taken out of it like out of everything else, but don't put any in. It can't be undone.
 */
export function noteInHistory(store: Store, event: HistoryEvent): void {
  const who = whoActs();
  const by = event.who === "buildflow" ? { id: "", name: "" } : (event.who ?? (who.itself ? { id: "", name: "" } : who));
  const org = !event.orgId || event.orgId === DEMO_ORG_ID ? "" : event.orgId;
  const what: What = {
    p: [],
    n: {},
    e: {
      kind: event.kind,
      said: cleanText(event.said, 200).text,
      ...(event.detail ? { detail: cleanText(event.detail, 300).text } : {}),
      ...(event.projectId ? { p: event.projectId } : {})
    }
  };
  nameThem(what, new Names(store, [], {}));
  store.transaction(() =>
    addLine(store, {
      act: newAct(),
      org,
      at: event.at ?? Date.now(),
      byId: by.id,
      byName: by.name,
      via: who.fromMac ? "mac" : "",
      undoOf: null,
      what
    })
  );
}
