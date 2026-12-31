/**
 * The keys of connected calendars are kept locked.
 *
 * What is looked at is the saved file, byte by byte, and not the table: SQLite leaves what was overwritten standing in its free
 * space, so a table without a readable key can lie in a file with one. The keys here are as long as Outlook's, longer than one page
 * of the file, because that is where it happens.
 */
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import express from "express";
import fs from "node:fs";
import type { Server } from "node:http";
import { openCalendarKey } from "../src/calendarKeys.js";
import { openUp as openPhoneKey } from "../src/features/sign-in/codes.js";
import { type App, freshApp, managerOf, removeTempDirs, workspace } from "./support/mac.js";

const SECRET = "a test secret, not a real one";
const HOUR = 60 * 60_000;
const EVENTS = "/api/calendar/events?from=2026-09-28T04:00:00.000Z&to=2026-10-05T04:00:00.000Z";

/** A key that says all along which one it is, so that a piece of it is found too. */
const longKey = (name: string, length: number) => {
  let key = "";
  for (let i = 0; key.length < length; i += 1) key += `${name}.${String(i).padStart(4, "0")}-`;
  return key.slice(0, length);
};
const REFRESH = longKey("refresh", 1400);
const ACCESS = longKey("access", 5200);
const NEXT_REFRESH = longKey("nextrefresh", 1400);
const NEXT_ACCESS = longKey("nextaccess", 5200);

/** How many pieces of 16 letters of this key can be read in the store's file. */
const piecesInFile = (app: App, key: string) => {
  const file = fs.readFileSync(managerOf(app).main.dataFilePath);
  let found = 0;
  for (let at = 0; at + 16 <= key.length; at += 16) if (file.includes(key.slice(at, at + 16))) found += 1;
  return found;
};

type Kept = { accountId: string; refreshToken: string; accessToken: string };
const table = (app: App) =>
  managerOf(app).main.all<Kept>("SELECT accountId, refreshToken, accessToken FROM calendar_connections ORDER BY accountId");

/** A row the way it was written before there was a lock. */
const oldRow = (app: App, accountId: string, keys: { refreshToken: string; accessToken: string; expiresAt?: number }) =>
  managerOf(app).main.run(
    `INSERT INTO calendar_connections (accountId, provider, email, refreshToken, accessToken, expiresAt, connectedAt)
     VALUES (?, 'google', 'dana@example.com', ?, ?, ?, '2026-09-20T12:00:00.000Z')`,
    [accountId, keys.refreshToken, keys.accessToken, keys.expiresAt ?? Date.now() + HOUR]
  );

const connection = (accountId: string, expiresAt = Date.now() + HOUR) => ({
  accountId,
  provider: "google",
  email: "dana@example.com",
  refreshToken: REFRESH,
  accessToken: ACCESS,
  expiresAt
});

describe("the keys of a connected calendar", () => {
  let server: Server;
  let base = "";
  /** What the stand-in for Google was shown. It answers only to the right keys. */
  const shown = { refresh: 0, access: [] as string[] };
  const before = { ...process.env };

  beforeAll(async () => {
    const google = express();
    google.use(express.urlencoded({ extended: false }));
    google.post("/token", (req, res) => {
      if (req.body.refresh_token !== REFRESH) return void res.status(400).json({ error: "invalid_grant" });
      shown.refresh += 1;
      res.json({ access_token: NEXT_ACCESS, refresh_token: NEXT_REFRESH, expires_in: 3600 });
    });
    google.get("/events", (req, res) => {
      const key = String(req.headers.authorization).replace("Bearer ", "");
      if (key !== ACCESS && key !== NEXT_ACCESS) return void res.status(401).json({ error: "unauthorized" });
      shown.access.push(key);
      res.json({
        items: [{ id: "1", summary: "Standup", start: { dateTime: "2026-09-28T14:00:00Z" }, end: { dateTime: "2026-09-28T14:30:00Z" } }]
      });
    });
    await new Promise<void>((resolve) => {
      server = google.listen(0, "127.0.0.1", () => resolve());
    });
    base = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
  });
  beforeEach(() => {
    shown.refresh = 0;
    shown.access = [];
    process.env.BUILDFLOW_SECRET = SECRET;
    process.env.GOOGLE_CLIENT_ID = "test-google-client";
    process.env.GOOGLE_CLIENT_SECRET = "test-secret";
    process.env.OAUTH_GOOGLE_TOKEN_URL = `${base}/token`;
    process.env.CALENDAR_GOOGLE_EVENTS_URL = `${base}/events`;
  });
  afterEach(() => {
    vi.restoreAllMocks();
    for (const name of [
      "BUILDFLOW_SECRET",
      "GOOGLE_CLIENT_ID",
      "GOOGLE_CLIENT_SECRET",
      "OAUTH_GOOGLE_TOKEN_URL",
      "CALENDAR_GOOGLE_EVENTS_URL"
    ]) {
      if (before[name] === undefined) delete process.env[name];
      else process.env[name] = before[name];
    }
  });
  afterAll(() => {
    server.close();
    removeTempDirs();
  });

  it("can't be read in the file, neither when connecting nor after a refresh, and still open the calendar", async () => {
    const app = await freshApp();
    const { owner, accountId } = await workspace(app);
    // used up already, so the first read has to refresh
    const saved = managerOf(app).main.saveCalendarConnection(connection(accountId, Date.now() - HOUR));
    expect(saved).toMatchObject({ refreshToken: REFRESH, accessToken: ACCESS });
    expect([piecesInFile(app, REFRESH), piecesInFile(app, ACCESS)]).toEqual([0, 0]);

    const read = await owner.get(EVENTS).expect(200);
    expect(read.body.events.map((event: { title: string }) => event.title)).toEqual(["Standup"]);
    expect(shown).toEqual({ refresh: 1, access: [NEXT_ACCESS] });
    expect(managerOf(app).main.calendarConnection(accountId, "google")).toMatchObject({
      refreshToken: NEXT_REFRESH,
      accessToken: NEXT_ACCESS
    });
    for (const key of [REFRESH, ACCESS, NEXT_REFRESH, NEXT_ACCESS]) expect(piecesInFile(app, key)).toBe(0);
    for (const kept of table(app)) expect([kept.refreshToken, kept.accessToken].every((key) => key.startsWith("v1:"))).toBe(true);
  });

  it("from before the lock still work, and are locked by the first read, with nothing of them left in the file", async () => {
    const app = await freshApp();
    const { owner, accountId } = await workspace(app);
    const main = managerOf(app).main;
    const others = [1, 2, 3, 4].map((n) => ({
      accountId: `acct-old-${n}`,
      refreshToken: longKey(`refresh${n}`, 1400),
      accessToken: longKey(`access${n}`, 5200)
    }));
    oldRow(app, others[0].accountId, others[0]);
    oldRow(app, accountId, { refreshToken: REFRESH, accessToken: ACCESS });
    for (const other of others.slice(1)) oldRow(app, other.accountId, other);
    main.flush();
    expect(piecesInFile(app, REFRESH), "the file as it was: readable").toBeGreaterThan(80);
    expect(piecesInFile(app, ACCESS)).toBeGreaterThan(300);

    const read = await owner.get(EVENTS).expect(200);
    expect(read.body.events).toHaveLength(1);
    expect(shown).toEqual({ refresh: 0, access: [ACCESS] });
    for (const key of [REFRESH, ACCESS, ...others.flatMap((other) => [other.refreshToken, other.accessToken])])
      expect(piecesInFile(app, key)).toBe(0);
    // everybody's were locked, each for their own login
    for (const other of others) expect(main.calendarConnection(other.accountId, "google")).toMatchObject(other);
    expect((await owner.get("/api/calendar/status").expect(200)).body.providers.google).toEqual({
      configured: true,
      connected: true,
      email: "dana@example.com"
    });
  });

  it("from before the lock can be refreshed and disconnected, also as the first thing that happens", async () => {
    const app = await freshApp();
    const { owner, accountId } = await workspace(app);
    oldRow(app, accountId, { refreshToken: REFRESH, accessToken: ACCESS, expiresAt: Date.now() - HOUR });
    managerOf(app).main.flush();
    expect((await owner.get(EVENTS).expect(200)).body.events).toHaveLength(1);
    expect(shown).toEqual({ refresh: 1, access: [NEXT_ACCESS] });
    for (const key of [REFRESH, ACCESS, NEXT_REFRESH, NEXT_ACCESS]) expect(piecesInFile(app, key)).toBe(0);

    oldRow(app, "acct-old", { refreshToken: longKey("gone", 1400), accessToken: "" });
    managerOf(app).main.flush();
    managerOf(app).main.deleteCalendarConnection("acct-old", "google");
    expect(piecesInFile(app, longKey("gone", 1400))).toBe(0);
  });

  it("are kept readable without a secret, and locked once there is one", async () => {
    delete process.env.BUILDFLOW_SECRET;
    const app = await freshApp();
    const { owner, accountId } = await workspace(app);
    managerOf(app).main.saveCalendarConnection(connection(accountId));
    expect(table(app)[0]).toMatchObject({ refreshToken: `open:${REFRESH}`, accessToken: `open:${ACCESS}` });
    expect((await owner.get(EVENTS).expect(200)).body.events).toHaveLength(1);

    process.env.BUILDFLOW_SECRET = SECRET;
    expect((await owner.get("/api/calendar/status").expect(200)).body.providers.google.connected).toBe(true);
    expect([piecesInFile(app, REFRESH), piecesInFile(app, ACCESS)]).toEqual([0, 0]);
    expect((await owner.get(`${EVENTS}&fresh=1`).expect(200)).body.events).toHaveLength(1);
  });

  it("count as not connected when the secret is lost or changed, without an error, until it is back or they connect again", async () => {
    const said = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const app = await freshApp();
    const { owner, accountId } = await workspace(app);
    const main = managerOf(app).main;
    main.saveCalendarConnection(connection(accountId));
    const status = async () => (await owner.get("/api/calendar/status").expect(200)).body.providers.google;

    for (const secret of ["another one", undefined]) {
      if (secret) process.env.BUILDFLOW_SECRET = secret;
      else delete process.env.BUILDFLOW_SECRET;
      expect(await status()).toEqual({ configured: true, connected: false, email: "", lost: true });
      expect((await owner.get(EVENTS).expect(200)).body).toMatchObject({ events: [], failed: [] });
      expect(main.calendarConnection(accountId, "google")).toBeUndefined();
    }
    expect(shown, "the provider was never asked with a key that isn't one").toEqual({ refresh: 0, access: [] });
    const words = said.mock.calls.flat().join("\n");
    expect(words.match(/calendar's keys can't be opened/g), "said once").toHaveLength(1);
    expect(words).not.toMatch(/refresh\.|access\.|v1:/);

    // the right secret comes back
    process.env.BUILDFLOW_SECRET = SECRET;
    expect(await status()).toEqual({ configured: true, connected: true, email: "dana@example.com" });
    expect((await owner.get(EVENTS).expect(200)).body.events).toHaveLength(1);

    // or it doesn't, and the person connects again
    process.env.BUILDFLOW_SECRET = "another one";
    expect((await status()).lost).toBe(true);
    main.saveCalendarConnection(connection(accountId));
    expect(await status()).toEqual({ configured: true, connected: true, email: "dana@example.com" });
  });

  it("open for their own login only, and not as the key of a phone", async () => {
    const app = await freshApp();
    const { accountId } = await workspace(app);
    const main = managerOf(app).main;
    main.saveCalendarConnection(connection(accountId));
    const [kept] = table(app);
    oldRow(app, "acct-thief", kept);
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    expect(main.calendarConnection("acct-thief", "google")).toBeUndefined();
    expect(main.lostCalendarConnections("acct-thief")).toEqual(["google"]);
    expect(openCalendarKey(kept.refreshToken, accountId)).toBe(REFRESH);
    expect(openPhoneKey(kept.refreshToken, accountId)).toBeNull();
  });
});
