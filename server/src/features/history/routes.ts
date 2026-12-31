/** The history of changes: reading it, and taking something back. */
import type express from "express";
import { HISTORY_ITSELF, isHistoryKind, type HistoryLine, type HistoryPage, type HistoryUndo } from "@buildflow/shared";
import type { BuildFlowStore } from "../../database.js";
import { can } from "../../permissions.js";
import type { FeatureContext } from "../index.js";
import { CannotUndo, changesByRow, checkUndo, undo, type Line, type Since, type Undoer } from "./undo.js";
import { thisIsAnUndo, whoIsActing } from "./who.js";
import { tellLine, type Reader } from "./words.js";
import { handOver, hasLinesWaiting, type LineRow, type What } from "./write.js";

const PAGE = 40;

/**
 * Behind the gate in app.ts: notes who is asking, and brings a workspace what the main file has kept for it. `ownStore` is the
 * caller's workspace, or nothing on a path that has none.
 */
export function keepHistory(app: express.Express, mainStore: BuildFlowStore, ownStore: () => BuildFlowStore | undefined): void {
  app.use(whoIsActing);
  app.use((req, _res, next) => {
    const own = ownStore();
    if (own && req.org && hasLinesWaiting(req.org.id)) bring(mainStore, own, req.org.id);
    next();
  });
}

function bring(main: BuildFlowStore, own: BuildFlowStore, orgId: string): void {
  try {
    handOver(main, own, orgId);
  } catch (error) {
    console.error("[history] lines about a workspace couldn't be brought to it:", error instanceof Error ? error.message : error);
  }
}

/** All lines, the newest first. */
const readLines = (store: BuildFlowStore): Line[] =>
  store
    .all<LineRow>("SELECT * FROM history WHERE org = '' ORDER BY at DESC, id DESC")
    .map((row) => ({ ...row, parsed: JSON.parse(row.what) as What }));

const byOf = (line: LineRow): HistoryLine["by"] => (line.byId || line.byName ? { id: line.byId || line.byName, name: line.byName } : null);

function undoOf(undoer: Undoer, line: Line, lines: Line[], since: Since): HistoryUndo {
  if (line.undoneBy !== null) {
    const later = lines.find((one) => one.id === line.undoneBy);
    return { state: "done", by: later?.byName || HISTORY_ITSELF.name, at: new Date(later?.at ?? line.at).toISOString() };
  }
  try {
    checkUndo(undoer, line, since);
    return { state: "can" };
  } catch (error) {
    if (error instanceof CannotUndo) return { state: "cannot", why: error.message, ...(error.rights ? { rights: true } : {}) };
    throw error;
  }
}

export function registerHistoryRoutes(app: express.Express, { store, mainStore, announce }: FeatureContext): void {
  const undoerOf = (req: express.Request): Undoer => ({
    // the demo's own file is the main one: then both are the same, and one transaction holds everything
    own: store,
    main: req.org!.id === "org-demo" ? store : mainStore,
    orgId: req.org!.id,
    person: { id: req.account!.id, role: req.account!.role }
  });
  /** What somebody is called now: a line keeps the name they had then. */
  const nameToday = (main: BuildFlowStore, id: string) => main.get<{ name: string }>("SELECT name FROM accounts WHERE id = ?", [id])?.name;
  const readerOf = (req: express.Request): Reader => ({ level: req.account!.role, accountId: req.account!.id });

  const page = (req: express.Request, project?: string): HistoryPage => {
    bring(mainStore, store, req.org!.id);
    const reader = readerOf(req);
    const undoer = undoerOf(req);
    const lines = readLines(store);
    const since = changesByRow(lines);
    const text = (name: string) => (typeof req.query[name] === "string" ? (req.query[name] as string).trim() : "");
    const words = text("search").toLowerCase().split(/\s+/).filter(Boolean).slice(0, 10);
    const [person, kind, before] = [text("person"), text("kind"), Number(text("before")) || null];

    const people = new Map<string, string>();
    const told: HistoryLine[] = [];
    let next: number | null = null;
    let started = before === null;
    for (const line of lines) {
      const by = byOf(line);
      const who = by ?? HISTORY_ITSELF;
      if (!project && !people.has(who.id)) people.set(who.id, who.name);
      if (!started) {
        started = line.id === before;
        continue;
      }
      if (next !== null) continue;
      if (person && who.id !== person) continue;
      const said = tellLine(line, line.parsed, reader, project);
      if (!said) continue;
      if (isHistoryKind(kind) && !said.kinds.includes(kind)) continue;
      if (words.length > 0) {
        const all = [
          said.title,
          said.project?.name,
          who.name,
          ...said.also,
          ...said.changes.flatMap((one) => [one.label, one.before, one.after])
        ]
          .join(" ")
          .toLowerCase();
        if (!words.every((word) => all.includes(word))) continue;
      }
      if (told.length === PAGE) {
        next = told[told.length - 1].id;
        continue;
      }
      told.push({
        id: line.id,
        at: new Date(line.at).toISOString(),
        by,
        ...(line.via === "mac" ? { fromMac: true } : {}),
        ...said,
        undo: req.readOnlyDemo
          ? { state: "cannot", why: "This is the demo. It can be looked at, not changed." }
          : undoOf(undoer, line, lines, since)
      });
    }
    return {
      lines: told,
      next,
      people: [...people]
        .map(([id, name]) => ({ id, name: nameToday(undoer.main, id) ?? name }))
        .sort((a, b) => a.name.localeCompare(b.name)),
      mayUndo: can(reader.level, "jobs.write")
    };
  };

  app.get("/api/history", (req, res) => {
    res.json(page(req));
  });

  app.get("/api/history/projects/:projectId", (req, res) => {
    const project = store.project(String(req.params.projectId));
    if (!project) {
      res.status(404).json({ error: "Project not found" });
      return;
    }
    res.json(page(req, project.project.id));
  });

  app.post("/api/history/:id/undo", (req, res) => {
    const undoer = undoerOf(req);
    bring(mainStore, store, req.org!.id);
    const lines = readLines(store);
    const line = lines.find((one) => one.id === Number(req.params.id));
    const said = line && tellLine(line, line.parsed, readerOf(req));
    if (!line || !said) {
      res.status(404).json({ error: "This change isn't in the history any more." });
      return;
    }
    if (line.undoneBy !== null) {
      res.status(409).json({ error: "This was undone already.", code: "undone" });
      return;
    }
    const { u } = line.parsed;
    thisIsAnUndo({ of: line.id, said: u?.said ?? said.title, again: Boolean(u) });
    try {
      undo(undoer, line, changesByRow(lines));
    } catch (error) {
      if (!(error instanceof CannotUndo)) throw error;
      res.status(error.rights ? 403 : 409).json({ error: error.message, code: "cannot-undo" });
      return;
    }
    bring(mainStore, store, req.org!.id);
    res.json({ ok: true });
    // the other open pages read the schedule again, as after the change itself
    const of = (...tables: string[]) => line.parsed.p.filter((part) => tables.includes(part.t)).map((part) => part.i);
    const bookings = of("assignments");
    const jobs = of("jobs", "projects", "phases", "job_dependencies");
    if (bookings.length > 0) announce(req, { kind: "assignments", op: "move", ids: bookings });
    if (jobs.length > 0) announce(req, { kind: "jobs", op: "job", ids: jobs });
    if (of("workspace_settings").includes("workCalendar")) announce(req, { kind: "calendar", op: "calendar", ids: [] });
  });
}
