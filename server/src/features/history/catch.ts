/**
 * Catching a change: SQLite itself writes down every row that is added, changed or deleted in a table of WATCHED (decided.ts), and the
 * next save makes one line of it (write.ts).
 *
 * WHY TRIGGERS AND NOT THE STORE'S FUNCTIONS. A row changes in about eighty places in database.ts, in schedule/repository.ts and in
 * whatever the next feature adds, and one that forgot to say so would be missing without anybody noticing. A trigger can't be
 * forgotten: it belongs to the table. What it can't know is who did it and what it was for, so who.ts carries the first along with
 * the request and words.ts works the second out from everything that changed together.
 *
 * They are ordinary triggers, kept in the file, not TEMP ones: sql.js closes and opens the database at every save, and making them
 * anew each time took as long as the save itself (7 to 8 ms, measured on 2026-12-31).
 */
import type { Database } from "sql.js";
import { hasTable } from "../tables.js";
import { SETTINGS, WATCHED, type Column, type Watched } from "./decided.js";

const PREFIX = "history_sees_";
const quoted = (text: string) => `'${text.replace(/'/g, "''")}'`;

const columnsOf = (db: Database, table: string): string[] =>
  (db.exec("SELECT name FROM pragma_table_info(?)", [table])[0]?.values ?? []).map(([name]) => String(name));

const howOf = (column: Column) => (column.is === "shown" || column.is === "kept" ? column.how : undefined);

/** What a trigger reads of one column: never the value itself where only that it changed, or how many, may be known. */
function reads(column: Column, name: string, side: "OLD" | "NEW", on: "INSERT" | "UPDATE" | "DELETE"): string {
  const how = howOf(column);
  if (how === "changed") {
    if (on !== "UPDATE") return "NULL";
    return side === "OLD" ? "0" : `(NEW."${name}" IS NOT OLD."${name}")`;
  }
  if (how === "count") return `(CASE WHEN json_valid(${side}."${name}") THEN json_array_length(${side}."${name}") ELSE 0 END)`;
  return `${side}."${name}"`;
}

const namesOf = (decision: "value" | "never") =>
  Object.entries(SETTINGS)
    .filter(([, setting]) => setting.is === decision)
    .map(([key]) => quoted(key))
    .join(", ");

/** The triggers of one table, by name. */
function triggersFor(table: string, watched: Watched, there: string[]): Map<string, string> {
  const key = watched.key ?? "id";
  const tracked = there.filter((name) => ["shown", "kept"].includes(watched.columns[name]?.is ?? ""));
  const alsoWhenGone = there.filter((name) => watched.columns[name]?.is === "gone");
  const settings = table === "workspace_settings";
  const row = (names: string[], side: "OLD" | "NEW", on: "INSERT" | "UPDATE" | "DELETE") =>
    `json_object(${names
      .map((name) => {
        if (settings && name === "value") {
          // a setting nobody has decided about says that it changed and nothing else
          const otherwise = on === "UPDATE" ? (side === "OLD" ? "0" : "1") : "NULL";
          return `'value', CASE WHEN ${side}.key IN (${namesOf("value")}) THEN ${side}.value ELSE ${otherwise} END`;
        }
        return `${quoted(name)}, ${reads(watched.columns[name], name, side, on)}`;
      })
      .join(", ")})`;
  const only = settings ? (side: "OLD" | "NEW") => `${side}.key NOT IN (${namesOf("never")})` : () => "1";
  const changed = tracked.map((name) => `OLD."${name}" IS NOT NEW."${name}"`).join(" OR ");
  const make = (on: "INSERT" | "UPDATE" | "DELETE", when: string, op: string, id: string, o: string, n: string) =>
    `CREATE TRIGGER ${PREFIX}${table}_${op} AFTER ${on} ON ${table} WHEN ${when} BEGIN ` +
    `INSERT INTO history_raw (t, op, id, o, n) VALUES (${quoted(table)}, '${op}', ${id}, ${o}, ${n}); END`;
  return new Map([
    [`${PREFIX}${table}_i`, make("INSERT", only("NEW"), "i", `NEW."${key}"`, "NULL", row(tracked, "NEW", "INSERT"))],
    [
      `${PREFIX}${table}_u`,
      make("UPDATE", `${only("NEW")} AND (${changed})`, "u", `NEW."${key}"`, row(tracked, "OLD", "UPDATE"), row(tracked, "NEW", "UPDATE"))
    ],
    [`${PREFIX}${table}_d`, make("DELETE", only("OLD"), "d", `OLD."${key}"`, row([...tracked, ...alsoWhenGone], "OLD", "DELETE"), "NULL")]
  ]);
}

const inTheFile = (db: Database): Map<string, string> =>
  new Map(
    (db.exec(`SELECT name, sql FROM sqlite_master WHERE type = 'trigger' AND name LIKE '${PREFIX}%'`)[0]?.values ?? []).map(
      ([name, sql]) => [String(name), String(sql)]
    )
  );

/**
 * Puts the triggers in, or corrects them, for the tables as they are now. After the tables are made and the first data is in: that
 * isn't anybody's change.
 */
export function startWatching(db: Database): void {
  const wanted = new Map<string, string>();
  for (const [table, watched] of Object.entries(WATCHED)) {
    if (!hasTable(db, table)) continue;
    for (const [name, sql] of triggersFor(table, watched, columnsOf(db, table))) wanted.set(name, sql);
  }
  const had = inTheFile(db);
  for (const [name, sql] of had) if (wanted.get(name) !== sql) db.exec(`DROP TRIGGER ${name}`);
  for (const [name, sql] of wanted) if (had.get(name) !== sql) db.exec(sql);
  if (somethingWasSeen(db)) db.exec("DELETE FROM history_raw");
  watchReplacedRows(db);
}

/** Before a table is changed: a trigger that names a column stands in the way of taking that column out. */
export function stopWatching(db: Database): void {
  for (const name of inTheFile(db).keys()) db.exec(`DROP TRIGGER ${name}`);
}

/** Without this a row that INSERT OR REPLACE throws out would go unseen. It belongs to the connection, and a save opens a new one. */
export function watchReplacedRows(db: Database): void {
  db.exec("PRAGMA recursive_triggers = ON");
}

export const somethingWasSeen = (db: Database): boolean => (db.exec("SELECT 1 FROM history_raw LIMIT 1")[0]?.values.length ?? 0) > 0;

export type Value = string | number | null;
export type Values = Record<string, Value>;
export type Seen = { t: string; op: "i" | "u" | "d"; id: string; o: Values | null; n: Values | null };

/** What was seen since the last save, oldest first. */
export function readSeen(db: Database): Seen[] {
  const rows = db.exec("SELECT t, op, id, o, n FROM history_raw ORDER BY seq")[0]?.values ?? [];
  return rows.map(([t, op, id, o, n]) => ({
    t: String(t),
    op: op as Seen["op"],
    id: String(id),
    o: o === null ? null : (JSON.parse(String(o)) as Values),
    n: n === null ? null : (JSON.parse(String(n)) as Values)
  }));
}

/** SQLite leaves what is deleted lying in the file until something is written over it, so here it is wiped. */
export function forgetSeen(db: Database): void {
  db.exec("PRAGMA secure_delete = ON; DELETE FROM history_raw; PRAGMA secure_delete = OFF");
}
