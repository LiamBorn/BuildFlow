/**
 * The tables of the history of changes, listed in features/tables.ts.
 *
 * `history` is the history itself, one row for each thing somebody did. `history_raw` is where the triggers put what they see until
 * the next save makes a line of it (catch.ts); nothing ever stays in it, so it is empty in every file on the disk.
 */
import type { FeatureTables } from "../tables.js";

export const HISTORY_TABLES: readonly FeatureTables[] = [
  {
    name: "history: lines, and what the triggers saw",
    up: (db) => {
      db.exec(`
        CREATE TABLE IF NOT EXISTS history (
          id INTEGER PRIMARY KEY,
          act TEXT NOT NULL,
          org TEXT NOT NULL DEFAULT '',
          at INTEGER NOT NULL,
          byId TEXT NOT NULL DEFAULT '',
          byName TEXT NOT NULL DEFAULT '',
          via TEXT NOT NULL DEFAULT '',
          what TEXT NOT NULL,
          undoOf INTEGER,
          undoneBy INTEGER
        );
        CREATE TABLE IF NOT EXISTS history_raw (
          seq INTEGER PRIMARY KEY,
          t TEXT NOT NULL,
          op TEXT NOT NULL,
          id TEXT NOT NULL,
          o TEXT,
          n TEXT
        );
      `);
    }
  }
];
