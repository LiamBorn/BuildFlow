/** The tables behind plans and payments. All of it lives in the main database; a workspace's own file gets them too and leaves them empty. */
import type { Database } from "sql.js";
import { hasColumn, hasTable, type FeatureTables } from "../tables.js";

/** What a subscription row needs besides what it had: which workspace it pays for, what was bought, and how fresh the row is. */
const SUBSCRIPTION_COLUMNS: ReadonlyArray<[name: string, type: string]> = [
  ["orgId", "TEXT"],
  /** "plan", or the add-on's id. */
  ["product", "TEXT"],
  /** 1 for real money, 0 for the payment service's test mode. */
  ["livemode", "INTEGER"],
  /** The day it was told to end. */
  ["endsAt", "TEXT"],
  /** When it ended, and why: "asked" or "unpaid". */
  ["endedAt", "TEXT"],
  ["endedBecause", "TEXT"],
  /** When the news this row holds happened at the payment service (seconds), and how far along the kind of news is. */
  ["newsAt", "INTEGER"],
  ["newsRank", "INTEGER"]
];

export const planTables: FeatureTables = {
  name: "plans: what was bought and what has been heard",
  up: (db: Database) => {
    // Small facts that have to outlive a restart: whether payments are on and since when, and who is on their way to the payment page.
    db.exec("CREATE TABLE IF NOT EXISTS plan_facts (key TEXT PRIMARY KEY, value TEXT NOT NULL, updatedAt TEXT NOT NULL)");
    // News from the payment service that was already used. It sends the same one again whenever it isn't sure we heard it.
    db.exec("CREATE TABLE IF NOT EXISTS plan_news (id TEXT PRIMARY KEY, type TEXT NOT NULL, heardAt TEXT NOT NULL)");
    if (!hasTable(db, "subscriptions")) return;
    for (const [name, type] of SUBSCRIPTION_COLUMNS) {
      if (!hasColumn(db, "subscriptions", name)) db.exec(`ALTER TABLE subscriptions ADD COLUMN ${name} ${type}`);
    }
    db.exec("CREATE INDEX IF NOT EXISTS subscriptions_org ON subscriptions (orgId)");
  }
};
