/**
 * Where the features added from 2026-12-31 on keep their tables: remembered by name, so branches can arrive in any order.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import initSqlJs from "sql.js";
import { describe, expect, it } from "vitest";
import { BuildFlowStore, LATEST_SCHEMA_VERSION } from "../src/database.js";
import { addFeatureTables, FEATURE_TABLES, hasColumn, hasTable, type FeatureTables } from "../src/features/tables.js";

const one: FeatureTables = { name: "one: a table", up: (db) => void db.exec("CREATE TABLE IF NOT EXISTS one (id TEXT PRIMARY KEY)") };
const two: FeatureTables = {
  name: "two: a column on it",
  up: (db) => {
    if (hasTable(db, "one") && !hasColumn(db, "one", "note")) db.exec("ALTER TABLE one ADD COLUMN note TEXT");
  }
};
const early: FeatureTables = { name: "early: written first, arrives last", up: (db) => void db.exec("CREATE TABLE early (id TEXT)") };

describe("the features' tables", () => {
  it("adds each one once, also one that arrives after those behind it", async () => {
    const db = new (await initSqlJs()).Database();
    expect(addFeatureTables(db, [one, two])).toEqual([one.name, two.name]);
    expect(hasColumn(db, "one", "note")).toBe(true);
    expect(addFeatureTables(db, [one, two])).toEqual([]);
    // "early" would fail if it ran twice
    expect(addFeatureTables(db, [early, one, two])).toEqual([early.name]);
    expect(addFeatureTables(db, [early, one, two])).toEqual([]);
    expect(hasTable(db, "early")).toBe(true);
    expect(hasTable(db, "none")).toBe(false);
    expect(hasColumn(db, "none", "id")).toBe(false);
  });

  it("leaves a database alone when there is nothing to add", async () => {
    const db = new (await initSqlJs()).Database();
    expect(addFeatureTables(db, [])).toEqual([]);
    expect(hasTable(db, "feature_tables")).toBe(false);
  });

  it("gives every table a name of its own, and can run each a second time", async () => {
    const names = FEATURE_TABLES.map(({ name }) => name);
    expect(new Set(names).size).toBe(names.length);
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "buildflow-features-"));
    const store = await BuildFlowStore.create(path.join(dir, "test.sqlite"), true);
    for (const { up } of FEATURE_TABLES) up((store as unknown as { db: Parameters<typeof up>[0] }).db);
    // the numbers stay what they were: these tables don't touch them
    expect(store.get<{ user_version: number }>("PRAGMA user_version")?.user_version).toBe(LATEST_SCHEMA_VERSION);
    store.close();
  });
});
