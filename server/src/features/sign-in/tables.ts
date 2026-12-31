/** What safer sign-in keeps, all of it in the main database (the workspaces' files get the same tables and leave them empty). */
import { hasColumn, hasTable, type FeatureTables } from "../tables.js";

/** Each has a line, or lines, for a login: they go when it goes (database.ts, purgeAccount and removeWorkspace). */
export const SIGN_IN_ACCOUNT_TABLES = ["account_security", "backup_codes", "second_step_tickets"] as const;

export const SIGN_IN_TABLES: readonly FeatureTables[] = [
  {
    name: "sign-in: second step, backup codes and devices",
    up: (db) => {
      db.exec(`
        -- One line for a login that has something to say here. Apart from the accounts table on purpose: what is in a line of
        -- accounts is sent to the page (toAccount), and the phone app's key must never be.
        --   secret, pendingSecret: the phone app's key, locked (codes.ts). Pending until one code has proved it.
        --   lastStep: the half minute of the last code that was taken, so no code works twice.
        --   lostReadyAt, lostEndsAt: without phone and codes, when one gets in without them, and until when.
        CREATE TABLE IF NOT EXISTS account_security (
          accountId TEXT PRIMARY KEY,
          passwordSetAt TEXT,
          secret TEXT,
          onSince TEXT,
          lastStep INTEGER NOT NULL DEFAULT 0,
          pendingSecret TEXT,
          pendingAt TEXT,
          lostReadyAt TEXT,
          lostEndsAt TEXT
        );
        CREATE TABLE IF NOT EXISTS backup_codes (
          accountId TEXT NOT NULL,
          codeHash TEXT NOT NULL,
          usedAt TEXT,
          PRIMARY KEY (accountId, codeHash)
        );
        -- Between the first and the second step. Not a session: nothing but the second step reads it.
        CREATE TABLE IF NOT EXISTS second_step_tickets (
          tokenHash TEXT PRIMARY KEY,
          accountId TEXT NOT NULL,
          orgId TEXT NOT NULL,
          remember INTEGER NOT NULL,
          way TEXT NOT NULL,
          expiresAt TEXT NOT NULL
        );
      `);
      if (!hasTable(db, "sessions")) return;
      // the devices are the sessions themselves, so a sign-in that ends takes its line with it
      for (const column of ["deviceId", "browser", "system", "deviceKind", "lastUsedAt"])
        if (!hasColumn(db, "sessions", column)) db.exec(`ALTER TABLE sessions ADD COLUMN ${column} TEXT`);
      // whoever is signed in stays signed in, and is on the list
      db.exec("UPDATE sessions SET deviceId = lower(hex(randomblob(12))) WHERE deviceId IS NULL");
    }
  }
];
