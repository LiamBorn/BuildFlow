/**
 * How a connected calendar's two keys are kept: locked (keyLock.ts), and opened again only inside the server. They let whoever has
 * them read a person's calendar, so they are never logged and never sent to the page.
 *
 * Connections made before 2026-12-31 have their keys as they came, with no mark in front. Those still open, and the store locks them
 * the next time it touches the table (database.ts, lockOpenCalendarKeys).
 */
import { keyLock } from "./keyLock.js";

const lock = keyLock("calendar connection keys, v1");

/** An empty key is "there is none", and stays empty: some answers come without a refresh key. */
export const lockCalendarKey = (key: string, accountId: string) => (key === "" ? "" : lock.lockUp(key, accountId));

/** Null when it can't be opened. No provider's key starts with one of our marks, so one without a mark is from before the lock. */
export const openCalendarKey = (kept: string, accountId: string) => (/^(v1|open):/.test(kept) ? lock.openUp(kept, accountId) : kept);

/** The same key locked, if it isn't yet. One that is locked is left alone, also when it can't be opened. */
export const lockKeptCalendarKey = (kept: string, accountId: string) =>
  kept.startsWith("v1:") ? kept : lockCalendarKey(openCalendarKey(kept, accountId) ?? "", accountId);

/** SQL for the rows with a key that isn't locked. */
export const HAS_AN_OPEN_KEY =
  "(refreshToken <> '' AND refreshToken NOT LIKE 'v1:%') OR (accessToken <> '' AND accessToken NOT LIKE 'v1:%')";
