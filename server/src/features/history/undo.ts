/**
 * Taking a change back.
 *
 * With the store's own functions and the same rights as the change itself, and only where nothing newer would be lost: every value
 * still has to be what the change made of it. Otherwise it says why it can't. Afterwards the rows are compared with what they were
 * before; if they aren't exactly that, all of it is called off.
 *
 * An Undo is a change like any other, so it is a line of its own (who.ts, write.ts), and can be undone in turn.
 */
import {
  calculateCpm,
  type CreateCrewInput,
  type Job,
  type PermissionLevel,
  type ScheduleAssignment,
  type TimeEntry,
  type UpdateProjectInput
} from "@buildflow/shared";
import type { BuildFlowStore } from "../../database.js";
import { spanIsForwards } from "../../jobWrites.js";
import { can, outranks, type Capability } from "../../permissions.js";
import type { Value, Values } from "./catch.js";
import { CREW_MIX, IN_THE_MAIN_FILE, WATCHED, columnOf } from "./decided.js";
import { LEVEL, dayWords } from "./words.js";
import { valueAsKept, type LineRow, type Part, type What } from "./write.js";

export type Undoer = {
  /** The workspace's own file, and the main one with the logins. The same one for the demo. */
  own: BuildFlowStore;
  main: BuildFlowStore;
  orgId: string;
  person: { id: string; role: PermissionLevel };
};

/** Why it can't be done. `rights`: somebody else could. */
export class CannotUndo extends Error {
  constructor(
    message: string,
    readonly rights = false
  ) {
    super(message);
    this.name = "CannotUndo";
  }
}

export type Line = LineRow & { parsed: What };

/* ── what can be undone at all ────────────────────────────────────────────── */

type Rule = {
  /** What a person has to be allowed to do: the change and the way back, both. */
  needs: Capability[];
  /** The columns the store has a function for. Without it nothing of a changed row can be put back. */
  columns?: string[];
  /** Why not, for a row that was added, changed or deleted. */
  no?: { i?: string; u?: string; d?: string };
};

const BEGAN = "This is where the workspace began.";
const NOT_HERE = "This can't be undone from here yet.";
const RECORD = "It is part of the record of the job, so it stays.";

const RULES: Record<string, Rule> = {
  projects: {
    needs: ["projects.write", "projects.delete"],
    columns: [
      "name",
      "location",
      "address",
      "type",
      "contractType",
      "managerId",
      "targetCompletion",
      "percentComplete",
      "status",
      "scheduleHealth",
      "value"
    ],
    no: { d: "A deleted project can't be put back. Its reports and photos went with it." }
  },
  phases: { needs: ["projects.write"], columns: ["startDate", "endDate"], no: { i: NOT_HERE, d: NOT_HERE } },
  jobs: {
    needs: ["jobs.write", "jobs.delete"],
    columns: [
      "status",
      "startDate",
      "endDate",
      "startTime",
      "endTime",
      "materialsStatus",
      "notes",
      "priority",
      "percentComplete",
      "actualStart",
      "actualFinish"
    ]
  },
  assignments: { needs: ["assignments.write"], columns: ["jobId", "crewId", "date"] },
  job_dependencies: { needs: ["dependencies.write"], no: { u: NOT_HERE } },
  crews: {
    needs: ["resources.write", "resources.delete"],
    columns: ["name", "specialty", "lead", "size", "rate", CREW_MIX]
  },
  equipment: { needs: ["resources.write", "resources.delete"], columns: ["name", "type", "status", "assignedTo"] },
  materials: { needs: ["resources.write", "materials.delete"], columns: ["projectId", "name", "status", "deliveryDate", "quantity"] },
  field_updates: {
    needs: ["field.report"],
    columns: ["projectId", "jobId", "message", "status"],
    no: { i: `A field report says what somebody saw. ${RECORD}`, d: NOT_HERE }
  },
  delayIQs: { needs: ["delayiq.log"], no: { i: `A delay says why time was lost. ${RECORD}`, u: NOT_HERE, d: NOT_HERE } },
  schedule_variances: {
    needs: ["variance.resolve"],
    no: {
      i: "BuildFlow only suggested this. Say no to it instead.",
      u: "This was an answer to a suggestion, and it has been given. Change the dates on the schedule instead."
    }
  },
  weather_conflicts: {
    needs: ["assignments.write"],
    no: {
      i: "BuildFlow only took note of the weather, so there is nothing to undo.",
      u: "This was an answer to the weather, and it has been given. Change the day on the schedule instead."
    }
  },
  weather_locations: { needs: ["projects.write"], columns: ["place", "searchText", "latitude", "longitude"] },
  time_entries: { needs: ["timecard.log"], columns: ["status"] },
  workspace_settings: { needs: ["org.settings"], columns: ["value"] },
  orgs: { needs: ["org.settings"], columns: ["name"], no: { i: BEGAN } },
  accounts: {
    needs: ["team.permission"],
    columns: ["role"],
    no: {
      i: "Someone who joined is taken out under People, in the settings.",
      d: "Their sign-in is gone. Invite them again instead."
    }
  },
  invites: {
    needs: ["team.invite", "team.invite.revoke"],
    no: {
      u: "An email that was sent can't be taken back. Withdraw the invite under People instead.",
      d: "The link in the old invite no longer works. Send a new one instead."
    }
  },
  users: {
    needs: ["team.remove"],
    no: {
      i: "Someone who joined is taken out under People, in the settings.",
      d: "An example teammate only comes with the sample data."
    }
  },
  // when a job is put back, the schedule builder's own copy of it finds its way back to it
  schedule_activities: { needs: ["jobs.write"], columns: ["sourceJobId"], no: { i: NOT_HERE, d: NOT_HERE } }
};

const SETTING_NEEDS: Record<string, Capability> = { workCalendar: "calendar.write", businessType: "org.settings" };

const PLAN = "The plan is changed under Billing, not here.";

const SETTING_NO: Record<string, string> = {
  selectedPlan: PLAN,
  selectedProducts: PLAN,
  seats: PLAN,
  trialEndsAt: PLAN,
  sampleData: "Sample data goes in and out as a whole, so it isn't undone here.",
  onboardingCompletedAt: BEGAN,
  "digest:lastSentWeek": "What was sent can't be taken back."
};

const parseMix = (mix: Value): CreateCrewInput["laborMix"] =>
  (JSON.parse(typeof mix === "string" ? mix : "[]") as Array<[string, string, number]>).map(([category, role, count]) => ({
    category: category as CreateCrewInput["laborMix"][number]["category"],
    role,
    count
  }));

/* ── what happened since ──────────────────────────────────────────────────── */

type Touched = { line: number; columns: Set<string> | null; gone: boolean; byId: string; by: string; at: number };

/** Every change that still counts, by row: what an Undo must not run over. */
export type Since = Map<string, Touched[]>;

export function changesByRow(lines: Line[]): Since {
  const since: Since = new Map();
  for (const line of lines) {
    // a change and its Undo cancel each other out
    if (line.undoneBy !== null || line.undoOf !== null) continue;
    for (const part of line.parsed.p) {
      const key = `${part.t}|${part.i}`;
      const touched: Touched = {
        line: line.id,
        columns: part.o === "u" ? new Set(Object.keys(part.c)) : null,
        gone: part.o === "d",
        byId: line.byId,
        by: line.byName || "BuildFlow",
        at: line.at
      };
      since.set(key, [...(since.get(key) ?? []), touched]);
    }
  }
  return since;
}

/* ── may it, and can it ───────────────────────────────────────────────────── */

const rowOf = (store: BuildFlowStore, part: Part): Values | undefined =>
  store.get<Values>(`SELECT * FROM ${part.t} WHERE "${WATCHED[part.t].key ?? "id"}" = ?`, [part.i]);

const valueNow = (store: BuildFlowStore, part: Part, row: Values, name: string): Value => valueAsKept(store, part.t, part.i, row, name);

const wasIs = (part: Part): Array<[string, Value, Value]> =>
  Object.entries(part.c).map(([name, value]) => (Array.isArray(value) ? [name, value[0], value[1]] : [name, null, value]));

const beforeOf = (part: Part): Values => Object.fromEntries(wasIs(part).map(([name, was]) => [name, was]));

const called = (part: Part) => part.s ?? `This ${WATCHED[part.t].one}`;

function mayUndo({ person }: Undoer, line: Line): void {
  for (const part of line.parsed.p) {
    const needs = [...(RULES[part.t]?.needs ?? [])];
    if (part.t === "workspace_settings") needs.splice(0, 1, SETTING_NEEDS[part.i] ?? "org.settings");
    if (part.t === "time_entries" && part.o === "u") needs.push("timecard.approve");
    if (!needs.every((need) => can(person.role, need))) throw new CannotUndo("Only the Workspace Owner or an Admin can undo this.", true);
    if (part.t === "accounts" && part.o === "u" && person.role !== "owner")
      throw new CannotUndo("Only the Workspace Owner can undo this.", true);
    if (part.t === "time_entries" && part.o !== "u" && part.c.accountId !== person.id)
      throw new CannotUndo("Only the person whose time it is can undo this.", true);
  }
}

/** Reasons that lie in what was changed, whoever asks and whatever happened since. */
function isTheKind(line: Line): void {
  const { p: parts, m, e, u } = line.parsed;
  if (e) throw new CannotUndo("This is something that happened, not a change, so there is nothing to undo.");
  const no = (part: Part) => {
    if (part.t === "workspace_settings" && (part.i in SETTING_NO || !(part.i in SETTING_NEEDS))) return SETTING_NO[part.i] ?? NOT_HERE;
    if (part.t === "users" && part.o === "u")
      return part.c.removedAt
        ? "Their sign-in is gone. Invite them again instead."
        : "A name is changed back by the person, in their own settings.";
    return RULES[part.t]?.no?.[part.o];
  };
  // the first that says something of its own, before the general ones
  const reason = parts.map(no).filter((why): why is string => Boolean(why));
  const best = reason.find((why) => why === BEGAN) ?? reason.find((why) => why !== NOT_HERE) ?? reason[0];
  if (best) throw new CannotUndo(best);
  if (Object.keys(m ?? {}).some((key) => key.split("|")[1] === "b"))
    throw new CannotUndo("There is only one baseline at a time, so the one before it is gone.");
  if (m) throw new CannotUndo("Too much changed at once to put all of it back safely.");
  if (!line.byId && !line.byName) throw new CannotUndo("BuildFlow did this by itself, so there is nothing of yours to undo.");
  if (u?.again) throw new CannotUndo("Undo the change itself, further down, instead of this line.");
  for (const part of parts) {
    const rule = RULES[part.t];
    if (!rule) throw new CannotUndo(NOT_HERE);
    if (part.o === "u") {
      const names = Object.keys(part.c);
      if (part.t === "accounts" && !names.includes("role"))
        throw new CannotUndo("A name or an email address is changed back by the person, in their own settings.");
      if (part.t === "accounts" && wasIs(part).some(([name, was, is]) => name === "role" && (was === "owner" || is === "owner")))
        throw new CannotUndo("Ownership is handed over, not undone. The new Workspace Owner can hand it back.");
      if (part.t === "orgs" && names.includes("plan")) throw new CannotUndo(PLAN);
      if (part.t === "field_updates" && !fieldReportOnlyLostItsJob(line, part) && names.some((name) => !rule.columns!.includes(name)))
        throw new CannotUndo("The progress and the photos of a report can't be put back.");
      else if (part.t !== "field_updates" && names.some((name) => !rule.columns?.includes(name))) throw new CannotUndo(NOT_HERE);
    }
    if (part.o !== "i" && part.x?.some((name) => columnOf(part.t, name)?.is !== "quiet")) {
      const typed = part.x.map((name) => columnOf(part.t, name)).find((column) => column?.is === "shown");
      throw new CannotUndo(
        typed?.is === "shown"
          ? `The old ${typed.label} had a link, a code or a very long text in it. The history doesn't keep those, so it can't put it back.`
          : "It was too big to be kept in full, so it can't be put back."
      );
    }
  }
}

/** A job that is deleted leaves its reports: they only stop pointing at it. */
const fieldReportOnlyLostItsJob = (line: Line, part: Part) =>
  part.t === "field_updates" && line.parsed.p.some((other) => other.t === "jobs" && other.o === "d");

const storeOf = ({ own, main }: Undoer, part: Part) => (part.t in IN_THE_MAIN_FILE ? main : own);

/** Whether everything is still as the change left it. */
function nothingNewer(undoer: Undoer, line: Line, since: Since): void {
  for (const part of line.parsed.p) {
    const store = storeOf(undoer, part);
    if (part.t === "invites") {
      // sent once more or not, it can be withdrawn until somebody has said yes to it
      const invite = rowOf(store, part);
      if (!invite) throw new CannotUndo("This invite was withdrawn already.");
      if (invite.acceptedAt) throw new CannotUndo(`${called(part)} has joined by now.`);
      continue;
    }
    const newer = (since.get(`${part.t}|${part.i}`) ?? []).filter(
      (one) => one.line > line.id && (part.o !== "u" || one.columns === null || Object.keys(part.c).some((name) => one.columns!.has(name)))
    );
    const last = newer[newer.length - 1];
    if (last && part.o !== "d") {
      const by = `by ${last.byId === undoer.person.id ? "you" : last.by} on ${dayWords(new Date(last.at).toISOString(), Date.now())}`;
      throw new CannotUndo(
        last.gone
          ? `${called(part)} was deleted later, ${by}.`
          : `${called(part)} was changed again later, ${by}. Undoing this would lose that.`
      );
    }
    const row = rowOf(store, part);
    if (part.o === "d") {
      if (row) throw new CannotUndo(`${called(part)} is already there again.`);
      continue;
    }
    if (!row) throw new CannotUndo(`${called(part)} isn't there any more.`);
    for (const [name, , is] of part.o === "u" ? wasIs(part) : allOf(part, row)) {
      if (columnOf(part.t, name)?.is === "gone") continue;
      if (valueNow(store, part, row, name) !== is)
        throw new CannotUndo(`${called(part)} is different by now. Undoing this would lose that.`);
    }
  }
}

/** Every tracked column of an added row, also those that were empty and aren't in the line. */
const allOf = (part: Part, row: Values): Array<[string, Value, Value]> =>
  [...new Set([...Object.keys(part.c), ...Object.keys(row)])]
    .filter((name) => ["shown", "kept"].includes(columnOf(part.t, name)?.is ?? ""))
    .map((name) => [name, null, (part.c[name] as Value | undefined) ?? null]);

/** Whether the place the rows go back to is still there and free, and nobody has built on what would go. */
function isStillRoom({ own, main, orgId, person }: Undoer, line: Line): void {
  const parts = line.parsed.p;
  const comesBack = (table: string, id: Value) => parts.some((part) => part.t === table && part.o === "d" && part.i === id);
  const there = (table: string, id: Value) =>
    typeof id !== "string" || !id || comesBack(table, id) || Boolean(rowOf(own, { t: table, i: id } as Part));
  const name = (id: Value, otherwise: string) => (typeof id === "string" && line.parsed.n[id]) || otherwise;
  const mine = new Set(parts.map((part) => part.i));

  for (const part of parts) {
    const back: Values = part.o === "i" ? {} : part.o === "u" ? { ...part.k, ...beforeOf(part) } : (part.c as Values);
    if (typeof back.projectId === "string" && !there("projects", back.projectId))
      throw new CannotUndo(`${name(back.projectId, "The project")} was deleted.`);
    if (part.t === "equipment" && !there("projects", back.assignedTo ?? null))
      throw new CannotUndo(`${name(back.assignedTo, "The project")} was deleted.`);
    if (part.t === "projects" && part.o === "u" && "managerId" in back && !own.canManageProject(String(back.managerId)))
      throw new CannotUndo(`${name(back.managerId, "The project manager from before")} isn't in the workspace any more.`);
    if ((part.t === "jobs" || part.t === "phases") && part.o === "u" && ("startDate" in back || "endDate" in back)) {
      const now = rowOf(own, part)!;
      const span = { startDate: String(back.startDate ?? now.startDate), endDate: String(back.endDate ?? now.endDate) };
      if (!spanIsForwards(span)) throw new CannotUndo("The other date was changed since, and the finish would come before the start.");
    }
    if (part.t === "assignments" && part.o !== "i") {
      if (!there("jobs", back.jobId)) throw new CannotUndo(`${name(back.jobId, "The job")} was deleted.`);
      if (!there("crews", back.crewId)) throw new CannotUndo(`${name(back.crewId, "The crew")} was deleted.`);
      // the same rule as booking a crew: one job a day, unless somebody says otherwise
      const other = own
        .all<{ id: string; jobId: string; name: string | null }>(
          "SELECT a.id, a.jobId, j.name FROM assignments a LEFT JOIN jobs j ON j.id = a.jobId WHERE a.crewId = ? AND substr(a.date, 1, 10) = substr(?, 1, 10)",
          [back.crewId, back.date]
        )
        .find((row) => !mine.has(row.id));
      if (other)
        throw new CannotUndo(
          `${name(back.crewId, "The crew")} is on ${other.name ?? "another job"} on ${dayWords(String(back.date), Date.now())} now.`
        );
    }
    if (part.t === "job_dependencies" && part.o === "d") {
      for (const id of [back.predecessorId, back.successorId])
        if (!there("jobs", id)) throw new CannotUndo(`${name(id, "The other job")} was deleted.`);
      const again = own.dependencies().some((link) => link.predecessorId === back.predecessorId && link.successorId === back.successorId);
      if (again) throw new CannotUndo("The two jobs are linked again already.");
    }
    if (part.t === "time_entries" && part.o === "d") {
      const clash = own
        .timeEntriesOn(person.id, String(back.date))
        .find((entry) => entry.clockIn < String(back.clockOut) && String(back.clockIn) < entry.clockOut);
      if (clash) throw new CannotUndo("There is other time on that day now that overlaps it.");
    }
    if (part.t === "accounts" && part.o === "u") {
      if (part.i === person.id) throw new CannotUndo("You can't change your own access.");
      const subject = main.accountsForOrg(orgId).find((one) => one.id === part.i);
      if (!subject) throw new CannotUndo(`${called(part)} isn't in the workspace any more.`);
      if (!outranks(person.role, subject.role)) throw new CannotUndo(`You can't change what the ${LEVEL[subject.role]} may do.`, true);
    }
    if (part.o === "i") {
      const built = builtOn(own, part, mine);
      if (built) throw new CannotUndo(`${called(part)} has ${built} by now. Undoing this would lose that.`);
    }
  }
}

/** What has been attached to something since it was added. */
function builtOn(own: BuildFlowStore, part: Part, mine: Set<string>): string | undefined {
  const on: Record<string, Array<[table: string, column: string]>> = {
    projects: [
      ["jobs", "projectId"],
      ["phases", "projectId"],
      ["materials", "projectId"],
      ["field_updates", "projectId"],
      ["delayIQs", "projectId"],
      ["readiness", "projectId"],
      ["inspections", "projectId"],
      ["equipment", "assignedTo"],
      ["time_entries", "projectId"]
    ],
    jobs: [
      ["assignments", "jobId"],
      ["job_dependencies", "predecessorId"],
      ["job_dependencies", "successorId"],
      ["field_updates", "jobId"],
      ["schedule_variances", "jobId"]
    ],
    crews: [["assignments", "crewId"]]
  };
  for (const [table, column] of on[part.t] ?? []) {
    const rows = own
      .all<{ id: string }>(`SELECT id FROM ${table} WHERE ${column} = ? LIMIT 50`, [part.i])
      .filter((row) => !mine.has(row.id));
    if (rows.length > 0) return rows.length === 1 ? `a ${WATCHED[table].one}` : WATCHED[table].many;
  }
  return undefined;
}

/** Throws CannotUndo with the reason, or returns. Changes nothing. */
export function checkUndo(undoer: Undoer, line: Line, since: Since): void {
  mayUndo(undoer, line);
  isTheKind(line);
  if (new Set(line.parsed.p.map((part) => storeOf(undoer, part))).size !== 1) throw new CannotUndo(NOT_HERE);
  nothingNewer(undoer, line, since);
  isStillRoom(undoer, line);
}

/* ── doing it ─────────────────────────────────────────────────────────────── */

/** The order things come back in: what others hang on first. They go in the opposite order. */
const ORDER = [
  "projects",
  "crews",
  "equipment",
  "materials",
  "jobs",
  "schedule_variances",
  "weather_conflicts",
  "field_updates",
  "job_dependencies",
  "assignments"
];
const orderOf = (part: Part) => {
  const at = ORDER.indexOf(part.t);
  return at < 0 ? ORDER.length : at;
};

/** There is no function for putting a deleted row back under its own id, and everything else knows it by that id. */
function putBack(store: BuildFlowStore, part: Part): void {
  const there = new Set(store.all<{ name: string }>("SELECT name FROM pragma_table_info(?)", [part.t]).map(({ name }) => name));
  const row: Values = { [WATCHED[part.t].key ?? "id"]: part.i };
  for (const [name, value] of Object.entries(part.c as Values)) if (there.has(name)) row[name] = value;
  // an open page that still has the old one must not be able to save over this one
  if (typeof row.version === "number") row.version += 1;
  const names = Object.keys(row);
  store.run(
    `INSERT INTO ${part.t} (${names.map((name) => `"${name}"`).join(", ")}) VALUES (${names.map(() => "?").join(", ")})`,
    Object.values(row)
  );
}

function setBack(undoer: Undoer, line: Line, part: Part): void {
  const { own, main, orgId } = undoer;
  const before = beforeOf(part);
  const orNothing = (value: Value) => value ?? undefined;
  switch (part.t) {
    case "jobs":
      own.updateJob(part.i, Object.fromEntries(Object.entries(before).map(([name, value]) => [name, orNothing(value)])) as Partial<Job>);
      return;
    case "assignments":
      own.updateAssignment(part.i, before as Partial<ScheduleAssignment>);
      return;
    case "projects": {
      const now = own.project(part.i)!.project;
      own.updateProject(part.i, {
        ...now,
        ...before,
        value: orNothing("value" in before ? before.value : (now.value ?? null))
      } as UpdateProjectInput);
      return;
    }
    case "phases":
      own.updatePhase(part.i, before);
      return;
    case "crews": {
      const now = own.crews().find((crew) => crew.id === part.i)!;
      own.updateCrew(part.i, {
        name: String(before.name ?? now.name),
        specialty: String(before.specialty ?? now.specialty),
        foreman: String(before.lead ?? now.lead),
        rate: Number(before.rate ?? now.rate),
        laborMix: CREW_MIX in before ? parseMix(before[CREW_MIX]) : now.laborMix
      });
      // the usual rate of the trade is told by having none
      if ("rate" in before && before.rate === null) own.run("UPDATE crews SET rate = NULL WHERE id = ?", [part.i]);
      return;
    }
    case "equipment": {
      const now = rowOf(own, part)!;
      const next = { ...now, ...before };
      own.updateEquipment(part.i, { ...next, assignedTo: orNothing(next.assignedTo) } as unknown as Parameters<
        BuildFlowStore["updateEquipment"]
      >[1]);
      return;
    }
    case "materials":
      own.updateMaterial(part.i, { ...rowOf(own, part)!, ...before } as unknown as Parameters<BuildFlowStore["updateMaterial"]>[1]);
      return;
    case "field_updates": {
      if (fieldReportOnlyLostItsJob(line, part)) {
        own.run("UPDATE field_updates SET jobId = ?, percentComplete = ? WHERE id = ?", [
          before.jobId ?? null,
          "percentComplete" in before ? before.percentComplete : null,
          part.i
        ]);
        return;
      }
      const now = own.fieldUpdates().find((update) => update.id === part.i)!;
      const next = { ...now, ...before };
      own.updateFieldUpdate(part.i, { ...next, jobId: next.jobId ?? undefined } as Parameters<BuildFlowStore["updateFieldUpdate"]>[1]);
      return;
    }
    case "schedule_activities":
      own.run("UPDATE schedule_activities SET sourceJobId = ? WHERE id = ?", [before.sourceJobId, part.i]);
      return;
    case "weather_locations": {
      const row = { ...rowOf(own, part)!, ...before };
      own.setWeatherLocation({
        projectId: part.i,
        query: String(row.searchText),
        place: String(row.place),
        latitude: Number(row.latitude),
        longitude: Number(row.longitude),
        updatedAt: new Date().toISOString(),
        updatedBy: undoer.person.id
      });
      return;
    }
    case "time_entries":
      if (before.status === "Submitted") own.reopenTimeEntries([part.i]);
      else own.approveTimeEntries([part.i], undoer.person.id);
      return;
    case "workspace_settings":
      own.setWorkspaceSetting(part.i, String(before.value));
      return;
    case "orgs":
      main.updateOrgName(orgId, String(before.name));
      return;
    case "accounts":
      main.setAccountPermission(part.i, orgId, before.role as PermissionLevel);
      return;
  }
}

function takeOut({ own, main, orgId, person }: Undoer, part: Part): void {
  if (part.t === "projects") own.deleteProject(part.i);
  else if (part.t === "jobs") own.deleteJob(part.i);
  else if (part.t === "assignments") own.deleteAssignment(part.i);
  else if (part.t === "job_dependencies") own.deleteDependency(part.i);
  else if (part.t === "crews") own.deleteCrew(part.i);
  else if (part.t === "equipment") own.deleteEquipment(part.i);
  else if (part.t === "materials") own.deleteMaterial(part.i);
  else if (part.t === "weather_locations") own.clearWeatherLocation(part.i);
  else if (part.t === "time_entries") own.removeTimeEntry(part.i, person.id);
  else if (part.t === "invites") main.revokeInvite(part.i, orgId);
  // without it the workspace has the usual working days again
  else if (part.t === "workspace_settings") own.run("DELETE FROM workspace_settings WHERE key = ?", [part.i]);
}

/** Whether the rows are what they were before the change. */
function isAsBefore(undoer: Undoer, part: Part): boolean {
  const store = storeOf(undoer, part);
  const row = rowOf(store, part);
  if (part.o === "i") return !row;
  if (!row) return false;
  return wasIs(part).every(([name, was, is]) => {
    if (columnOf(part.t, name)?.is === "gone") return true;
    return valueNow(store, part, row, name) === (part.o === "u" ? was : is);
  });
}

/** Does it, all of it or none. Throws CannotUndo when it can't. */
export function undo(undoer: Undoer, line: Line, since: Since): void {
  checkUndo(undoer, line, since);
  const { own } = undoer;
  const parts = line.parsed.p;
  const of = (o: Part["o"]) => parts.filter((part) => part.o === o).sort((a, b) => orderOf(a) - orderOf(b));
  storeOf(undoer, parts[0]).transaction(() => {
    for (const part of of("d")) {
      if (part.t === "time_entries") {
        own.addTimeEntry({ approvedBy: null, approvedAt: null, projectId: null, notes: "", ...part.c, id: part.i } as unknown as TimeEntry);
        continue;
      }
      if (part.t === "weather_locations") {
        putBack(own, { ...part, c: { ...part.c, updatedAt: new Date().toISOString(), updatedBy: undoer.person.id } });
        continue;
      }
      putBack(own, part);
      if (part.t === "crews" && part.c[CREW_MIX])
        setBack(undoer, line, { ...part, o: "u", c: { [CREW_MIX]: [part.c[CREW_MIX] as Value, null] } });
      // its notes ("Double-booked crew") are worked out for the day as it is now, and its neighbours'
      if (part.t === "assignments") own.updateAssignment(part.i, {});
    }
    for (const part of of("u")) setBack(undoer, line, part);
    for (const part of of("i").reverse()) takeOut(undoer, part);
    if (parts.some((part) => part.t === "job_dependencies" && part.o === "d") && goesInACircle(own))
      throw new CannotUndo("The jobs are linked differently by now, and this link would make them wait for each other.");
    if (!parts.every((part) => isAsBefore(undoer, part)))
      throw new CannotUndo("It couldn't be put back exactly as it was, so nothing was changed.");
  });
}

function goesInACircle(own: BuildFlowStore): boolean {
  const { cycle } = calculateCpm(
    own.jobs().map((job) => ({ id: job.id, duration: 1 })),
    own
      .dependencies()
      .map((link) => ({ predecessorId: link.predecessorId, successorId: link.successorId, type: link.type, lag: link.lagDays }))
  );
  return Boolean(cycle);
}
