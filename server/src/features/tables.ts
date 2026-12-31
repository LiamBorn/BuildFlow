/**
 * Tables and columns of the features added from 2026-12-31 on, each in a file of its own.
 *
 * Why not SCHEMA_MIGRATIONS in database.ts: that list is numbered, and a database skips every number at or below the one it has
 * already reached, silently and for good. Several features are built side by side, on branches that arrive in any order, so two of
 * them with one number, or a lower number arriving later, would leave a table missing. These are remembered by NAME, one by one
 * (the table `feature_tables`), so the order they arrive in doesn't matter.
 *
 * TO ADD ONE, put it in features/<feature>/tables.ts and list it here.
 * - name: "<feature>: what it is". Never change or reuse one that has been used.
 * - up: runs once for EVERY database file: the main one, which holds the logins, and each workspace's own. A table that belongs to
 *   only one kind is made in both and stays empty in the other, like the ones before it. Before changing a table that exists in only
 *   one kind of file (accounts, sessions, invites…), check that it is there.
 * - Write it so that it can run twice: CREATE TABLE IF NOT EXISTS, and hasColumn() before ALTER TABLE.
 */
import type { Database } from "sql.js";
import { HISTORY_TABLES } from "./history/tables.js";
import { planTables } from "./plans/tables.js";
import { SIGN_IN_TABLES } from "./sign-in/tables.js";

export type FeatureTables = { name: string; up: (db: Database) => void };

export const FEATURE_TABLES: readonly FeatureTables[] = [...HISTORY_TABLES, ...SIGN_IN_TABLES, planTables];

export function hasTable(db: Database, table: string): boolean {
  const found = db.exec("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?", [table]);
  return (found[0]?.values.length ?? 0) > 0;
}

/** False as well when the table itself isn't there. */
export function hasColumn(db: Database, table: string, column: string): boolean {
  const found = db.exec("SELECT 1 FROM pragma_table_info(?) WHERE name = ?", [table, column]);
  return (found[0]?.values.length ?? 0) > 0;
}

const alreadyThere = (db: Database): Set<string> =>
  new Set((db.exec("SELECT name FROM feature_tables")[0]?.values ?? []).map(([name]) => String(name)));

/** Whether this database is still without one of them. */
export function featureTablesMissing(db: Database, tables: readonly FeatureTables[] = FEATURE_TABLES): boolean {
  if (tables.length === 0) return false;
  if (!hasTable(db, "feature_tables")) return true;
  const had = alreadyThere(db);
  return tables.some(({ name }) => !had.has(name));
}

/** Runs what this database hasn't had yet. Returns whether there was anything. */
export function addFeatureTables(db: Database, tables: readonly FeatureTables[] = FEATURE_TABLES): string[] {
  if (tables.length === 0) return [];
  db.exec("CREATE TABLE IF NOT EXISTS feature_tables (name TEXT PRIMARY KEY, addedAt TEXT NOT NULL)");
  const had = alreadyThere(db);
  const added: string[] = [];
  for (const { name, up } of tables) {
    if (had.has(name)) continue;
    up(db);
    db.run("INSERT INTO feature_tables (name, addedAt) VALUES (?, ?)", [name, new Date().toISOString()]);
    had.add(name);
    added.push(name);
  }
  return added;
}
