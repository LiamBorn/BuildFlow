/**
 * A line of the history in the words a contractor uses.
 *
 * Done when the history is read, not when it is written, so that a better sentence is better for the old lines too. One line is one
 * thing somebody did: of everything that changed together the most telling part makes the title ("Moved Mainline milling from Tue,
 * Jan 5 to Thu, Jan 7") and the rest comes along quietly ("2 bookings moved too").
 */
import {
  WEATHER_CAUSE_LABEL,
  normalizeWorkCalendar,
  onboardingProductOptions,
  type HistoryChange,
  type HistoryKind,
  type PermissionLevel,
  type WeatherCause
} from "@buildflow/shared";
import { can } from "../../permissions.js";
import type { Value } from "./catch.js";
import { CREW_MIX, MONEY_SETTINGS, SETTINGS, WATCHED, columnOf, type How } from "./decided.js";
import type { LineRow, Part, What } from "./write.js";

export type Reader = { level: PermissionLevel; accountId: string };

export type Told = {
  title: string;
  project: { id: string; name: string } | null;
  changes: HistoryChange[];
  also: string[];
  kinds: HistoryKind[];
};

/* ── values ───────────────────────────────────────────────────────────────── */

const DAY = 24 * 60 * 60 * 1000;

const plural = (many: number, one: string, more: string) => `${many} ${many === 1 ? one : more}`;
const listed = (names: string[], max = 3): string => {
  const shown = names.slice(0, max);
  if (names.length > max) return `${shown.join(", ")} and ${names.length - max} more`;
  return shown.length < 2 ? (shown[0] ?? "") : `${shown.slice(0, -1).join(", ")} and ${shown[shown.length - 1]}`;
};
const upper = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
const quoted = (text: string) => `"${text}"`;

/** "Tue, Jan 5"; with the year when it is so far from the day it was written that it could be misread. */
export function dayWords(value: string, at: number): string {
  const day = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  if (!day) return value;
  const date = new Date(Date.UTC(Number(day[1]), Number(day[2]) - 1, Number(day[3])));
  if (Number.isNaN(date.getTime())) return value;
  const far = Math.abs(date.getTime() - at) > 180 * DAY;
  return new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    ...(far ? { year: "numeric" } : {}),
    timeZone: "UTC"
  }).format(date);
}

function clockWords(value: string): string {
  const clock = /^(\d{1,2}):(\d{2})$/.exec(value);
  if (!clock) return value;
  const hours = Number(clock[1]);
  return `${hours % 12 || 12}:${clock[2]} ${hours < 12 ? "AM" : "PM"}`;
}

const money = (value: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: Number.isInteger(value) ? 0 : 2 }).format(
    value
  );

export const LEVEL: Record<string, string> = { owner: "Workspace Owner", admin: "Admin", member: "Member" };
const A_LEVEL: Record<string, string> = { owner: "the Workspace Owner", admin: "an Admin", member: "a Member" };

const DATE_RULE: Record<string, string> = {
  SNET: "Start no earlier than",
  SNLT: "Start no later than",
  FNET: "Finish no earlier than",
  FNLT: "Finish no later than",
  MSO: "Must start on",
  MFO: "Must finish on",
  ASAP: "As soon as possible",
  ALAP: "As late as possible"
};

const LINK: Record<string, string> = {
  FS: "The next one starts when the first is finished",
  SS: "Both start together",
  FF: "Both finish together",
  SF: "The next one finishes when the first starts"
};

const GONE: Partial<Record<How, string>> = {
  person: "someone who left",
  crew: "a deleted crew",
  job: "a deleted job",
  project: "a deleted project"
};

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
function weekWords(days: number[]): string {
  const sorted = [...days].sort((a, b) => a - b);
  if (sorted.length === 0) return "No days";
  const inARow = sorted.length > 2 && sorted.every((day, index) => index === 0 || day === sorted[index - 1] + 1);
  return inARow ? `${WEEKDAYS[sorted[0]]}–${WEEKDAYS[sorted[sorted.length - 1]]}` : sorted.map((day) => WEEKDAYS[day]).join(", ");
}

/** One line of the history, while it is being put in words. */
class Telling {
  constructor(
    readonly line: Pick<LineRow, "at" | "byId">,
    readonly what: What,
    readonly parts: Part[],
    readonly counts: Array<{ t: string; o: string; many: number }>
  ) {}

  only(parts: Part[]): Telling {
    return new Telling(this.line, this.what, parts, this.counts);
  }

  name(id: Value | undefined, how: How): string {
    if (typeof id !== "string" || !id) return "";
    return this.what.n[id] ?? GONE[how] ?? "";
  }

  day(value: Value | undefined): string {
    return typeof value === "string" ? dayWords(value, this.line.at) : "";
  }

  /** A value in words; "" when there was nothing. */
  say(value: Value | undefined, how: How | undefined): string {
    if (value === null || value === undefined || value === "") return "";
    switch (how) {
      case "date":
        return this.day(value);
      case "clock":
        return clockWords(String(value));
      case "number":
        return typeof value === "number" ? value.toLocaleString("en-US") : String(value);
      case "percent":
        return `${value}%`;
      case "money":
        return typeof value === "number" ? money(value) : String(value);
      case "rate":
        return typeof value === "number" ? `${money(value)} an hour` : String(value);
      case "days":
        return plural(Number(value), "day", "days");
      case "minutes":
        return Number(value) === 0 ? "None" : `${value} min`;
      case "yesno":
        return value ? "Yes" : "No";
      case "level":
        return LEVEL[String(value)] ?? String(value);
      case "plan":
        return upper(String(value));
      case "count":
        return Number(value) === 0 ? "None" : String(value);
      case "person":
      case "crew":
      case "job":
      case "project":
        return this.name(value, how);
      case "mix":
        return this.mix(value);
      case "changed":
        return "";
      default:
        return String(value);
    }
  }

  private mix(value: Value): string {
    try {
      const rows = JSON.parse(String(value)) as Array<[string, string, number]>;
      return rows.map(([, role, many]) => `${role} ${many}`).join(", ") || "Nobody yet";
    } catch {
      return "";
    }
  }

  /** What to call a row: its name, or what it is. */
  called(part: Part): string {
    return part.s ? part.s : `a ${WATCHED[part.t].one}`;
  }

  /** The value of a column as it is after the change, or was before a deletion. */
  value(part: Part, name: string): Value | undefined {
    const value = part.c[name];
    if (value === undefined) return part.k?.[name];
    return Array.isArray(value) ? value[1] : value;
  }

  /** The shown columns of a changed row, with the value before and after. */
  changes(part: Part, except: string[] = []): Array<HistoryChange & { name: string; how: How }> {
    const order = [...Object.keys(WATCHED[part.t].columns), CREW_MIX];
    return Object.keys(part.c)
      .sort((a, b) => order.indexOf(a) - order.indexOf(b))
      .flatMap((name) => {
        const column = columnOf(part.t, name);
        const value = part.c[name];
        if (column?.is !== "shown" || except.includes(name) || !Array.isArray(value)) return [];
        // how many people a crew has follows from who is in it
        if (part.t === "crews" && name === "size" && part.c[CREW_MIX]) return [];
        const word = name === "type" && part.t === "job_dependencies" ? LINK : name === "constraintType" ? DATE_RULE : undefined;
        const [before, after] = value.map((one) => (word ? (word[String(one)] ?? "") : this.say(one, column.how)));
        return [{ name, how: column.how, label: upper(column.label), before, after }];
      });
  }

  /** A few values of a row that was added or deleted. */
  facts(part: Part, names: string[]): HistoryChange[] {
    return names.flatMap((name) => {
      const column = columnOf(part.t, name);
      if (column?.is !== "shown") return [];
      const text = this.say(part.c[name] as Value, column.how);
      if (!text || (column.how === "count" && text === "None")) return [];
      return [{ label: upper(column.label), before: part.o === "d" ? text : "", after: part.o === "d" ? "" : text }];
    });
  }
}

/* ── sentences ────────────────────────────────────────────────────────────── */

/** `rank`: the lowest makes the title. `aside`: how it is said when something else is the title. */
type Say = { rank: number; title: string; aside?: string | null; changes?: HistoryChange[]; parts: Part[]; kinds?: HistoryKind[] };

const SHORT = 44;

/** "Changed the status of Mainline milling from Planned to Ready", "Set the …", "Changed the status, priority and notes of …" */
function changedWords(changes: Array<HistoryChange & { how: How }>, of: string): string {
  if (changes.length === 1) {
    const [{ label, before, after, how }] = changes;
    const lower = label.charAt(0).toLowerCase() + label.slice(1);
    const short = how !== "long" && how !== "mix" && before.length <= SHORT && after.length <= SHORT;
    if (!before && !after) return `Changed the ${lower} of ${of}`;
    if (!before) return short ? `Set the ${lower} of ${of} to ${after}` : `Added the ${lower} of ${of}`;
    if (!after) return `Cleared the ${lower} of ${of}`;
    return short
      ? `${how === "date" ? "Moved" : "Changed"} the ${lower} of ${of} from ${before} to ${after}`
      : `Changed the ${lower} of ${of}`;
  }
  const labels = changes.map(({ label }) => label.charAt(0).toLowerCase() + label.slice(1));
  return labels.length > 3 ? `Changed ${labels.length} things about ${of}` : `Changed the ${listed(labels)} of ${of}`;
}

const plain = (changes: Array<HistoryChange & { name?: string; how?: How }>): HistoryChange[] =>
  changes.map(({ label, before, after }) => ({ label, before, after }));

const FACTS: Record<string, string[]> = {
  projects: ["location", "managerId", "targetCompletion", "value"],
  phases: ["startDate", "endDate"],
  jobs: ["startDate", "endDate", "status"],
  crews: ["specialty", "lead", CREW_MIX],
  equipment: ["type", "status"],
  materials: ["quantity", "deliveryDate", "status"],
  delayIQs: ["category", "impactDays", "description"],
  field_updates: ["message", "percentComplete", "photos"],
  readiness: ["dueDate"],
  inspections: ["scheduledAt"],
  time_entries: ["clockIn", "clockOut", "breakMinutes", "projectId", "notes"],
  weather_locations: ["place"],
  schedule_activities: ["crewId", "notes"]
};

const RANKS: Record<string, number> = {
  projects: 20,
  crews: 21,
  equipment: 22,
  materials: 23,
  schedule_variances: 30,
  weather_conflicts: 31,
  field_updates: 32,
  delayIQs: 34,
  jobs: 40,
  phases: 41,
  job_dependencies: 42,
  assignments: 43,
  time_entries: 45
};
const rankOf = (table: string) => RANKS[table] ?? 50;

/** Things with a name of their own that were added, deleted or changed. */
function namedThings(tell: Telling, table: string): Say[] {
  const says: Say[] = [];
  const parts = tell.parts.filter((part) => part.t === table);
  const { one, many } = WATCHED[table];
  for (const [o, verb] of [
    ["i", "Added"],
    ["d", "Deleted"]
  ] as const) {
    const those = parts.filter((part) => part.o === o);
    if (those.length === 0) continue;
    const names = those.map((part) => part.s).filter((name): name is string => Boolean(name));
    const title =
      those.length === 1
        ? names.length === 1
          ? `${verb} the ${one} ${names[0]}`
          : `${verb} a ${one}`
        : `${verb} ${those.length} ${many}${names.length > 0 ? `: ${listed(names)}` : ""}`;
    says.push({ rank: rankOf(table), title, parts: those, changes: those.length === 1 ? tell.facts(those[0], FACTS[table] ?? []) : [] });
  }
  const changed = parts.filter((part) => part.o === "u").map((part) => ({ part, changes: tell.changes(part) }));
  for (const { part, changes } of changed.filter(({ changes: list }) => list.length > 0)) {
    const renamed = part.c.name;
    const title =
      changes.length === 1 && Array.isArray(renamed)
        ? `Renamed the ${one} ${renamed[0]} to ${renamed[1]}`
        : changedWords(changes, Array.isArray(renamed) ? String(renamed[1]) : tell.called(part));
    says.push({ rank: rankOf(table) + 0.5, title, parts: [part], changes: plain(changes) });
  }
  return says;
}

/** Jobs: a move of the dates is said as a move. */
function jobs(tell: Telling): Say[] {
  const says: Say[] = [];
  const moved: Part[] = [];
  const rest: Part[] = [];
  for (const part of tell.parts.filter((one) => one.t === "jobs"))
    if (part.o === "u" && (part.c.startDate || part.c.endDate)) moved.push(part);
    else rest.push(part);
  const moves = moved.map((part) => {
    const start = part.c.startDate as [Value, Value] | undefined;
    const end = part.c.endDate as [Value, Value] | undefined;
    const others = tell.changes(part, ["startDate", "endDate"]);
    let title: string;
    if (start && end) {
      const length = (first: Value, last: Value) => Math.round((Date.parse(String(last)) - Date.parse(String(first))) / DAY);
      title =
        length(start[0], end[0]) === length(start[1], end[1])
          ? `Moved ${tell.called(part)} from ${tell.day(start[0])} to ${tell.day(start[1])}`
          : `Changed the dates of ${tell.called(part)}`;
    } else {
      const [which, value] = start ? (["start", start] as const) : (["finish", end!] as const);
      title = `Moved the ${which} of ${tell.called(part)} from ${tell.day(value[0])} to ${tell.day(value[1])}`;
    }
    return { part, title, changes: tell.changes(part), others };
  });
  if (moves.length > 0) {
    // the first is what somebody took hold of; the others went along
    const [first, ...along] = moves;
    says.push({ rank: 40, title: first.title, parts: moves.map(({ part }) => part), changes: plain(first.changes) });
    if (along.length === 1) says.push({ rank: 44, title: along[0].title, parts: [] });
    else if (along.length > 1) {
      says.push({ rank: 44, title: `Moved ${along.length} more jobs: ${listed(along.map(({ part }) => tell.called(part)))}`, parts: [] });
    }
  }
  return [...says, ...namedThings(tell.only(rest), "jobs")];
}

function bookings(tell: Telling): Say[] {
  const says: Say[] = [];
  const parts = tell.parts.filter((part) => part.t === "assignments");
  const group = (o: Part["o"]) => {
    const groups = new Map<string, Part[]>();
    for (const part of parts.filter((one) => one.o === o)) {
      const key = `${tell.value(part, "jobId")}|${tell.value(part, "crewId")}`;
      groups.set(key, [...(groups.get(key) ?? []), part]);
    }
    return [...groups.values()];
  };
  const job = (part: Part) => tell.name(tell.value(part, "jobId"), "job");
  const crew = (part: Part) => tell.name(tell.value(part, "crewId"), "crew");
  const days = (those: Part[]) => {
    const sorted = [...new Set(those.map((part) => String(tell.value(part, "date")).slice(0, 10)))].sort();
    return sorted.length === 1
      ? tell.day(sorted[0])
      : `${sorted.length} days, ${tell.day(sorted[0])} to ${tell.day(sorted[sorted.length - 1])}`;
  };
  for (const those of group("i"))
    says.push({
      rank: 43,
      title: `Booked ${crew(those[0])} on ${job(those[0])} for ${days(those)}`,
      aside: `${plural(those.length, "booking", "bookings")} added`,
      parts: those
    });
  for (const those of group("d"))
    says.push({
      rank: 43,
      title: `Took ${crew(those[0])} off ${job(those[0])} ${those.length === 1 ? "on" : "for"} ${days(those)}`,
      aside: `${plural(those.length, "booking", "bookings")} taken off`,
      parts: those
    });
  const moved = parts.filter((part) => part.o === "u");
  if (moved.length > 0) {
    const [first] = moved;
    const [date, who, what] = [first.c.date, first.c.crewId, first.c.jobId] as Array<[Value, Value] | undefined>;
    const [wasJob, isJob] = what ? [tell.name(what[0], "job"), tell.name(what[1], "job")] : [job(first), job(first)];
    let title: string;
    if (what) title = `Moved ${crew(first)} from ${wasJob} to ${isJob} on ${tell.day(tell.value(first, "date"))}`;
    else if (who && !date)
      title = `Gave ${isJob} on ${tell.day(tell.value(first, "date"))} to ${tell.name(who[1], "crew")} instead of ${tell.name(who[0], "crew")}`;
    else if (who && date)
      title = `Moved ${isJob} from ${tell.name(who[0], "crew")} on ${tell.day(date[0])} to ${tell.name(who[1], "crew")} on ${tell.day(date[1])}`;
    else if (moved.length === 1) title = `Moved ${crew(first)} on ${isJob} from ${tell.day(date![0])} to ${tell.day(date![1])}`;
    else title = `Moved ${moved.length} bookings${new Set(moved.map(job)).size === 1 ? ` of ${isJob}` : ""}`;
    says.push({
      rank: 43,
      title:
        moved.length > 1 && (what || who)
          ? `Changed ${moved.length} bookings${new Set(moved.map(job)).size === 1 ? ` of ${isJob}` : ""}`
          : title,
      aside: `${plural(moved.length, "booking", "bookings")} moved too`,
      parts: moved,
      changes: moved.length === 1 ? plain(tell.changes(first)) : []
    });
  }
  return says;
}

function links(tell: Telling): Say[] {
  return tell.parts
    .filter((part) => part.t === "job_dependencies")
    .map((part) => {
      const first = tell.name(tell.value(part, "predecessorId"), "job");
      const next = tell.name(tell.value(part, "successorId"), "job");
      const lag = Number(tell.value(part, "lagDays") ?? 0);
      const how: HistoryChange[] = [{ label: "How", before: "", after: LINK[String(tell.value(part, "type"))] ?? "" }];
      if (lag) how.push({ label: "Days in between", before: "", after: String(lag) });
      if (part.o === "i")
        return { rank: 42, title: `Linked ${next} to ${first}`, aside: `Linked ${next} to ${first}`, parts: [part], changes: how };
      if (part.o === "d") return { rank: 42, title: `Removed the link between ${first} and ${next}`, parts: [part] };
      return { rank: 42, title: `Changed the link between ${first} and ${next}`, parts: [part], changes: plain(tell.changes(part)) };
    });
}

function reports(tell: Telling): Say[] {
  const says: Say[] = [];
  for (const part of tell.parts.filter((one) => one.t === "field_updates")) {
    const job = tell.value(part, "jobId");
    const on = job ? ` on ${tell.name(job, "job")}` : "";
    if (part.o === "i") {
      says.push({ rank: 32, title: `Sent in a field report${on}`, parts: [part], changes: tell.facts(part, FACTS.field_updates) });
    } else if (part.o === "d") {
      says.push({ rank: 32, title: `Deleted a field report${on}`, parts: [part], changes: tell.facts(part, FACTS.field_updates) });
    } else if (!tell.parts.some((other) => other.t === "jobs" && other.o === "d")) {
      // when a job is deleted its reports lose it, and that is all that happens to them
      says.push({ rank: 32, title: `Changed a field report${on}`, parts: [part], changes: plain(tell.changes(part)) });
    }
  }
  return says;
}

function suggestions(tell: Telling): Say[] {
  const says: Say[] = [];
  for (const part of tell.parts.filter((one) => one.t === "schedule_variances")) {
    const job = tell.name(tell.value(part, "jobId"), "job") || "a job";
    if (part.o === "i")
      says.push({ rank: 60, title: `Suggested new dates for ${job}`, aside: `BuildFlow suggested new dates for ${job}`, parts: [part] });
    if (part.o !== "u") continue;
    const note = tell.changes(part).filter((change) => change.after);
    const status = (part.c.status as [Value, Value] | undefined)?.[1];
    if (status === "accepted") says.push({ rank: 30, title: `Said yes to the new dates for ${job}`, parts: [part], changes: plain(note) });
    if (status === "rejected") says.push({ rank: 30, title: `Said no to the new dates for ${job}`, parts: [part], changes: plain(note) });
  }
  return says;
}

function weather(tell: Telling): Say[] {
  const says: Say[] = [];
  const parts = tell.parts.filter((part) => part.t === "weather_conflicts");
  const cause = (part: Part) => (WEATHER_CAUSE_LABEL[String(tell.value(part, "cause")) as WeatherCause] ?? "Bad weather").toLowerCase();
  const job = (part: Part) => tell.name(tell.value(part, "jobId"), "job") || "a job";
  const found = parts.filter((part) => part.o === "i");
  if (found.length === 1) {
    says.push({
      rank: 31,
      title: `Saw ${cause(found[0])} coming for ${job(found[0])} on ${tell.day(tell.value(found[0], "date"))}`,
      parts: found
    });
  } else if (found.length > 1) {
    const names = [...new Set(found.map(job))];
    says.push({ rank: 31, title: `Saw bad weather coming for ${plural(names.length, "job", "jobs")}: ${listed(names)}`, parts: found });
  }
  for (const part of parts.filter((one) => one.o === "u")) {
    const status = (part.c.status as [Value, Value] | undefined)?.[1];
    const day = tell.day(tell.value(part, "date"));
    if (status === "cancelled")
      says.push({ rank: 31, title: `Called off ${job(part)} on ${day} because of ${cause(part)}`, parts: [part] });
    if (status === "kept") says.push({ rank: 31, title: `Kept ${job(part)} on for ${day}, with ${cause(part)} coming`, parts: [part] });
  }
  for (const part of tell.parts.filter((one) => one.t === "weather_locations")) {
    const project = tell.what.n[part.i] ?? "a project";
    const place = tell.value(part, "place");
    says.push({
      rank: 33,
      title:
        part.o === "d"
          ? `Set the forecast of ${project} back to its own address`
          : `Set the forecast of ${project} to ${place ?? "another place"}`,
      parts: [part],
      changes: part.o === "u" ? plain(tell.changes(part)) : []
    });
  }
  return says;
}

function time(tell: Telling): Say[] {
  const says: Say[] = [];
  const parts = tell.parts.filter((part) => part.t === "time_entries");
  if (parts.length === 0) return says;
  const whose = (part: Part) => {
    if (tell.value(part, "accountId") === tell.line.byId) return "their";
    const name = tell.name(tell.value(part, "userId"), "person");
    return name ? `${name}'s` : "someone's";
  };
  const days = (those: Part[]) => {
    const dates = [...new Set(those.map((part) => String(tell.value(part, "date"))))].sort();
    return dates.length === 1 ? tell.day(dates[0]) : `${dates.length} days, ${tell.day(dates[0])} to ${tell.day(dates[dates.length - 1])}`;
  };
  const status = (part: Part) => (part.c.status as [Value, Value] | undefined)?.[1];
  const groups: Array<[(part: Part) => boolean, (those: Part[]) => string]> = [
    [(part) => part.o === "i", (those) => `Put in ${whose(those[0])} time for ${days(those)}`],
    [(part) => part.o === "d", (those) => `Took out ${whose(those[0])} time for ${days(those)}`],
    [(part) => part.o === "u" && status(part) === "Approved", (those) => `Approved ${whose(those[0])} time for ${days(those)}`],
    [
      (part) => part.o === "u" && status(part) === "Submitted",
      (those) => `Took back the approval of ${whose(those[0])} time for ${days(those)}`
    ],
    [(part) => part.o === "u" && status(part) === undefined, (those) => `Changed ${whose(those[0])} time for ${days(those)}`]
  ];
  for (const [belongs, words] of groups) {
    const people = new Map<string, Part[]>();
    for (const part of parts.filter(belongs)) people.set(whose(part), [...(people.get(whose(part)) ?? []), part]);
    for (const those of people.values()) {
      const [one] = those;
      const changes = those.length > 1 ? [] : one.o === "u" ? plain(tell.changes(one, ["status"])) : tell.facts(one, FACTS.time_entries);
      says.push({ rank: 45, title: words(those), parts: those, changes });
    }
  }
  return says;
}

function people(tell: Telling): Say[] {
  const says: Say[] = [];
  const of = (table: string) => tell.parts.filter((part) => part.t === table);
  const change = (part: Part, name: string) => part.c[name] as [Value, Value] | undefined;
  const [accounts, users, invites] = [of("accounts"), of("users"), of("invites")];
  const began = tell.parts.some((part) => part.t === "orgs" && part.o === "i");

  for (const part of accounts.filter((one) => one.o === "i")) {
    if (began) continue;
    const level = A_LEVEL[String(tell.value(part, "role"))] ?? "a Member";
    says.push({
      rank: 3,
      title: part.i === tell.line.byId ? `Joined the workspace as ${level}` : `Added ${tell.called(part)} as ${level}`,
      parts: [part]
    });
  }
  const removed = users.filter((part) => part.o === "u" && change(part, "removedAt")?.[1]);
  for (const part of removed) {
    const account = change(part, "accountId")?.[0] ?? tell.value(part, "accountId");
    says.push({
      rank: 3,
      title: account === tell.line.byId ? "Left the workspace" : `Removed ${tell.called(part)} from the workspace`,
      parts: [part]
    });
  }
  if (removed.length === 0)
    for (const part of accounts.filter((one) => one.o === "d"))
      says.push({
        rank: 3,
        title: part.i === tell.line.byId ? "Left the workspace" : `Removed ${tell.called(part)} from the workspace`,
        parts: [part]
      });

  const levels = accounts.filter((part) => part.o === "u" && part.c.role);
  const owner = levels.find((part) => change(part, "role")?.[1] === "owner");
  for (const part of owner ? [owner] : levels) {
    const [was, is] = change(part, "role")!.map(String);
    says.push({
      rank: 4,
      title: `Made ${tell.called(part)} ${A_LEVEL[is] ?? is}`,
      parts: owner ? levels : [part],
      changes: [{ label: "Access", before: LEVEL[was] ?? was, after: LEVEL[is] ?? is }]
    });
  }
  const renamed = new Set<unknown>();
  for (const part of accounts.filter((one) => one.o === "u")) {
    const own = part.i === tell.line.byId;
    const name = change(part, "name");
    if (name) {
      renamed.add(name[1]);
      says.push({
        rank: 5,
        title: own ? `Changed their name from ${name[0]} to ${name[1]}` : `Changed the name of ${name[0]} to ${name[1]}`,
        parts: [part]
      });
    }
    if (part.c.email)
      says.push({
        rank: 5,
        title: own ? "Changed their email address" : `Changed the email address of ${tell.called(part)}`,
        parts: [part]
      });
  }
  for (const part of users) {
    if (part.o === "i") says.push({ rank: 6, title: `Added ${tell.called(part)} to the team`, parts: [part] });
    if (part.o === "d")
      says.push({ rank: 6, title: `Removed ${part.c.isSample ? "the example teammate " : ""}${tell.called(part)}`, parts: [part] });
    if (part.o !== "u" || removed.includes(part)) continue;
    const changes = tell.changes(part, renamed.has(change(part, "name")?.[1]) ? ["name"] : []);
    if (changes.length > 0) says.push({ rank: 6, title: changedWords(changes, tell.called(part)), parts: [part], changes: plain(changes) });
  }

  const sent = invites.filter((part) => part.o === "i");
  for (const part of sent) {
    const again = invites.some((other) => other.o === "d" && other.s === part.s);
    const level = A_LEVEL[String(tell.value(part, "permission"))] ?? "a Member";
    says.push({ rank: 7, title: again ? `Invited ${part.s} again, as ${level}` : `Invited ${part.s} as ${level}`, parts: [part] });
  }
  for (const part of invites) {
    if (part.o === "d" && !sent.some((other) => other.s === part.s))
      says.push({ rank: 7, title: `Took back the invite to ${part.s}`, parts: [part] });
    if (part.o === "u" && part.c.sentAt && !part.c.acceptedAt)
      // again, or for the first time: it waits until whoever wrote it has confirmed their own email
      says.push({ rank: 7, title: `Sent ${part.s} the invite`, parts: [part] });
    if (part.o === "u" && part.c.permission)
      says.push({ rank: 7, title: changedWords(tell.changes(part), `the invite to ${part.s}`), parts: [part] });
  }
  return says;
}

const productNames = (value: Value): string => {
  try {
    const ids = JSON.parse(String(value ?? "[]")) as string[];
    return listed(ids.map((id) => onboardingProductOptions.find((product) => product.id === id)?.label ?? "").filter(Boolean)) || "None";
  } catch {
    return "None";
  }
};

function workspace(tell: Telling): Say[] {
  const says: Say[] = [];
  const settings = tell.parts.filter((part) => part.t === "workspace_settings");
  const setting = (key: string) => settings.find((part) => part.i === key);
  const values = (part: Part): [Value, Value] => {
    const value = part.c.value;
    if (Array.isArray(value)) return value;
    return part.o === "d" ? [value ?? null, null] : [null, value ?? null];
  };
  const say = (key: string, value: Value): string => {
    const decided = SETTINGS[key];
    if (decided?.is !== "value" || value === null) return "";
    if (decided.how === "list") return productNames(value);
    if (decided.how === "calendar") return weekWords(normalizeWorkCalendar(JSON.parse(String(value)) as object).workingDays);
    return tell.say(value, decided.how);
  };

  const org = tell.parts.find((part) => part.t === "orgs");
  const setUp = setting("onboardingCompletedAt");
  // on a project of the sample data it is that line too, only with what came to this project
  const sample = setting("sampleData");
  if (org?.o === "i") {
    says.push({ rank: 1, title: `Created the workspace ${org.s ?? ""}`.trim(), parts: [org, ...settings], kinds: ["settings"] });
    if (!setUp) return says;
  }
  if (setUp) {
    const changes = ["businessType", "selectedPlan", "selectedProducts"].flatMap((key) => {
      const part = setting(key);
      return part && say(key, values(part)[1])
        ? [{ label: upper((SETTINGS[key] as { label: string }).label), before: "", after: say(key, values(part)[1]) }]
        : [];
    });
    says.push({ rank: 1.5, title: "Set up the workspace", parts: settings, changes, kinds: ["settings"] });
    return says;
  }
  if (sample) {
    says.push({
      rank: 2,
      title: sample.o === "d" ? "Took the sample data out again" : "Filled the workspace with sample data",
      parts: settings,
      kinds: ["settings"]
    });
    return says;
  }
  if (org?.o === "u") {
    const [name, plan] = [org.c.name, org.c.plan] as Array<[Value, Value] | undefined>;
    if (name) says.push({ rank: 8, title: `Renamed the workspace from ${name[0]} to ${name[1]}`, parts: [org] });
    if (plan)
      says.push({
        rank: 8,
        title: `Changed the plan from ${tell.say(plan[0], "plan")} to ${tell.say(plan[1], "plan")}`,
        parts: [org],
        kinds: ["money"]
      });
  }
  for (const part of settings) {
    const [was, is] = values(part);
    const [before, after] = [say(part.i, was), say(part.i, is)];
    const kinds: HistoryKind[] = MONEY_SETTINGS.has(part.i) ? ["money", "settings"] : ["settings"];
    if (part.i === "workCalendar") {
      says.push({ rank: 9, ...calendar(tell, was, is), parts: [part], kinds });
      continue;
    }
    const decided = SETTINGS[part.i];
    if (part.i === "digest:lastSentWeek") {
      says.push({ rank: 9, title: `Sent out the weekly summary for the week of ${after}`, parts: [part], kinds: ["schedule"] });
      continue;
    }
    if (decided?.is !== "value") {
      says.push({ rank: 12, title: "Changed a setting of the workspace", parts: [part], kinds });
      continue;
    }
    if (part.i === "trialEndsAt") {
      says.push({ rank: 11, title: `Started the free days, until ${after}`, parts: [part], kinds });
      continue;
    }
    says.push({
      rank: 10,
      title:
        before && after
          ? `Changed the ${decided.label} from ${before} to ${after}`
          : after
            ? `Set the ${decided.label} to ${after}`
            : `Cleared the ${decided.label}`,
      parts: [part],
      changes: [{ label: upper(decided.label), before, after }],
      kinds
    });
  }
  return says;
}

function calendar(tell: Telling, was: Value, is: Value): { title: string; changes: HistoryChange[] } {
  const read = (value: Value) => normalizeWorkCalendar(value === null ? null : (JSON.parse(String(value)) as object));
  const [before, after] = [read(was), read(is)];
  const changes: HistoryChange[] = [];
  const [daysBefore, daysAfter] = [weekWords(before.workingDays), weekWords(after.workingDays)];
  if (daysBefore !== daysAfter) changes.push({ label: "Working days", before: daysBefore, after: daysAfter });
  const missing = (from: typeof before, against: typeof before) =>
    from.holidays
      .filter((day) => !against.holidays.some((other) => other.date === day.date))
      .map((day) => `${day.name} (${tell.day(day.date)})`);
  const [added, gone] = [missing(after, before), missing(before, after)];
  if (added.length > 0) changes.push({ label: "Days off added", before: "", after: listed(added, 4) });
  if (gone.length > 0) changes.push({ label: "Days off removed", before: listed(gone, 4), after: "" });
  if (daysBefore !== daysAfter) return { title: `Changed the working days from ${daysBefore} to ${daysAfter}`, changes };
  if (added.length === 1 && gone.length === 0) return { title: `Added a day off: ${added[0]}`, changes: [] };
  if (gone.length === 1 && added.length === 0) return { title: `Took out a day off: ${gone[0]}`, changes: [] };
  return { title: changes.length > 0 ? "Changed the days off" : "Saved the working days", changes };
}

/** What was only counted. */
function counted(tell: Telling): Say[] {
  const says: Say[] = [];
  const of = (o: string) => tell.counts.filter((count) => count.o === o && WATCHED[count.t]);
  const words = (o: string) =>
    of(o)
      .filter(({ t }) => !["crew_role_counts", "workspace_settings"].includes(t))
      .sort((a, b) => rankOf(a.t) - rankOf(b.t))
      .map(({ t, many }) => plural(many, WATCHED[t].one, WATCHED[t].many));
  const baseline = of("b").reduce((total, { many }) => total + many, 0);
  if (baseline > 0)
    says.push({
      rank: 39,
      title: `Saved today's plan as the baseline for ${plural(baseline, "job", "jobs")}`,
      parts: [],
      kinds: ["schedule"]
    });
  const kinds = (o: string) => [...new Set(of(o).map(({ t }) => WATCHED[t].kind))];
  const [added, deleted, changed] = [words("i"), words("d"), words("u")];
  if (added.length > 0)
    says.push({ rank: 61, title: `Added ${listed(added, 6)}`, aside: `With ${listed(added, 6)}`, parts: [], kinds: kinds("i") });
  if (deleted.length > 0)
    says.push({
      rank: 62,
      title: `Deleted ${listed(deleted, 6)}`,
      aside: `${upper(listed(deleted, 6))} went with it`,
      parts: [],
      kinds: kinds("d")
    });
  if (changed.length > 0)
    says.push({ rank: 63, title: `Changed ${listed(changed, 6)}`, aside: `Changed ${listed(changed, 6)}`, parts: [], kinds: kinds("u") });
  return says;
}

const DONE_ABOVE = new Set([
  "jobs",
  "assignments",
  "job_dependencies",
  "field_updates",
  "schedule_variances",
  "weather_conflicts",
  "weather_locations",
  "time_entries",
  "accounts",
  "users",
  "invites",
  "orgs",
  "workspace_settings",
  "crew_role_counts"
]);

/* ── a line ───────────────────────────────────────────────────────────────── */

/** Whether this person may see a part: other people's time is for those who approve it. */
const maySee = (part: Part, reader: Reader) => {
  if (part.t !== "time_entries" || can(reader.level, "timecard.approve")) return true;
  const whose = part.c.accountId ?? part.k?.accountId;
  return whose === reader.accountId;
};

function kindsOf(part: Part): HistoryKind[] {
  const watched = WATCHED[part.t];
  const shown = Object.keys(part.c).map((name) => columnOf(part.t, name));
  const money = part.o === "u" && shown.some((column) => column?.is === "shown" && column.money);
  return money ? [watched.kind, "money"] : [watched.kind];
}

/** The parts and counts of a line that this person may see, of one project or of all. */
export function visibleParts(
  what: What,
  reader: Reader,
  project?: string
): { parts: Part[]; counts: Array<{ t: string; o: string; many: number }> } {
  const parts = what.p.filter((part) => maySee(part, reader) && (!project || part.p?.includes(project)));
  const counts = new Map<string, { t: string; o: string; many: number }>();
  for (const [key, many] of Object.entries(what.m ?? {})) {
    const [t, o, where] = key.split("|");
    if (project && where !== project) continue;
    if (t === "time_entries" && !can(reader.level, "timecard.approve")) continue;
    const had = counts.get(`${t}|${o}`);
    counts.set(`${t}|${o}`, { t, o, many: many + (had?.many ?? 0) });
  }
  return { parts, counts: [...counts.values()] };
}

/** The line in words, or null when there is nothing in it for this person. */
export function tellLine(line: Pick<LineRow, "at" | "byId">, what: What, reader: Reader, project?: string): Told | null {
  if (what.e) {
    if (project && what.e.p !== project) return null;
    return {
      title: what.e.said,
      project: what.e.p ? { id: what.e.p, name: what.n[what.e.p] ?? "a deleted project" } : null,
      changes: [],
      also: what.e.detail ? [what.e.detail] : [],
      kinds: [what.e.kind]
    };
  }
  const { parts, counts } = visibleParts(what, reader, project);
  const samples = what.p.filter(
    (part) => part.t === "workspace_settings" && ["sampleData", "onboardingCompletedAt"].includes(part.i) && part.o === "i"
  );
  if (project && samples.length > 0) {
    if (counts.length === 0 && parts.length === 0) return null;
    return {
      title: "Filled the workspace with sample data",
      project: { id: project, name: what.n[project] ?? "a deleted project" },
      changes: [],
      also: [],
      kinds: ["schedule"]
    };
  }
  if (parts.length === 0 && counts.length === 0) return null;
  // of what was too much to list a few are still there: they belong to the number
  const isCounted = (part: Part) => counts.some((count) => count.t === part.t && count.o === part.o);
  const tell = new Telling(
    line,
    what,
    parts.filter((part) => !isCounted(part)),
    counts.map((count) => ({ ...count, many: count.many + parts.filter((part) => part.t === count.t && part.o === count.o).length }))
  );
  const says = [
    ...workspace(tell),
    ...people(tell),
    ...suggestions(tell),
    ...weather(tell),
    ...reports(tell),
    ...jobs(tell),
    ...links(tell),
    ...bookings(tell),
    ...time(tell),
    ...[...new Set(parts.map((part) => part.t))].filter((table) => !DONE_ABOVE.has(table)).flatMap((table) => namedThings(tell, table)),
    ...counted(tell)
  ].sort((a, b) => a.rank - b.rank);
  if (says.length === 0) return null;
  const [first, ...rest] = says;
  const deleted = first.parts.some((part) => part.o === "d");
  const also = rest
    // what goes away with something that is deleted is counted, not listed
    .filter((say) => !(deleted && say.parts.length > 0 && say.parts.every((part) => part.o === "d")))
    .map((say) => (say.aside === undefined ? say.title : say.aside))
    .filter((text, at, all): text is string => Boolean(text) && text !== first.title && all.indexOf(text) === at);
  if (deleted) {
    const along = new Map<string, number>();
    for (const say of rest) for (const part of say.parts) if (part.o === "d") along.set(part.t, (along.get(part.t) ?? 0) + 1);
    if (along.size > 0)
      also.unshift(
        `${upper(
          listed(
            [...along].map(([t, many]) => plural(many, WATCHED[t].one, WATCHED[t].many)),
            6
          )
        )} went with it`
      );
  }
  const kinds = [
    ...new Set([
      ...(first.kinds ?? first.parts.flatMap(kindsOf)),
      ...parts.flatMap((part) => (part.t === "workspace_settings" ? [] : kindsOf(part)))
    ])
  ];
  const where = project ?? projectOf(first, parts, counts, what);
  const title = !what.u ? first.title : what.u.again ? `Did ${quoted(what.u.said)} again` : `Undid ${quoted(what.u.said)}`;
  return {
    title,
    project: where ? { id: where, name: what.n[where] ?? "a deleted project" } : null,
    changes: first.changes ?? [],
    also: what.u ? [] : also.slice(0, 5),
    kinds: kinds.length > 0 ? kinds : ["schedule"]
  };
}

/** The project a line is about, when it is one. */
function projectOf(first: Say, parts: Part[], counts: unknown[], what: What): string | undefined {
  const of = (those: Part[]) => [...new Set(those.map((part) => part.p?.[0]).filter((id): id is string => Boolean(id)))];
  const lead = of(first.parts);
  if (lead.length > 0) return lead.length === 1 ? lead[0] : undefined;
  const all = of(parts);
  if (all.length === 1) return all[0];
  if (all.length > 1 || counts.length === 0) return undefined;
  const counted = [...new Set(Object.keys(what.m ?? {}).map((key) => key.split("|")[2]))].filter(Boolean);
  return counted.length === 1 ? counted[0] : undefined;
}
