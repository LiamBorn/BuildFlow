/**
 * An outage at Google or Microsoft doesn't disconnect anybody's calendar.
 *
 * A calendar's access key runs out every hour, and the next read asks the provider for a new one. When that fails, only the
 * provider's own "this refresh key is no good" (OAuth `invalid_grant`) ends the connection. Everything else says nothing about the
 * person's connection: it is kept, the read says the calendar couldn't be reached, and the next read tries again.
 */
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import express, { type Response } from "express";
import type { Server } from "node:http";
import { calendarEventCache } from "../src/calendar.js";
import { type Agent, type App, freshApp, managerOf, removeTempDirs, workspace } from "./support/mac.js";

const HOUR = 60 * 60_000;
const EVENTS = "/api/calendar/events?from=2026-09-28T04:00:00.000Z&to=2026-10-05T04:00:00.000Z";
const REFRESH = "refresh-key-of-dana";
const ENV = {
  BUILDFLOW_SECRET: "a test secret, not a real one",
  GOOGLE_CLIENT_ID: "test-google-client",
  GOOGLE_CLIENT_SECRET: "test-client-secret",
  OAUTH_GOOGLE_TOKEN_URL: "",
  CALENDAR_GOOGLE_EVENTS_URL: ""
};

describe("a calendar whose key has run out", () => {
  const before = { ...process.env };
  let server: Server;
  let app: App;
  let owner: Agent;
  let accountId = "";
  /** What the stand-in for Google answers when it is asked for a new key; null for the new key itself. */
  let trouble: ((res: Response) => void) | null = null;
  let said: string[] = [];

  beforeAll(async () => {
    const google = express();
    google.use(express.urlencoded({ extended: false }));
    google.post("/token", (req, res) => {
      if (trouble) return void trouble(res);
      if (req.body.refresh_token !== REFRESH) return void res.status(400).json({ error: "invalid_grant" });
      res.json({ access_token: "new-access-key", expires_in: 3600 });
    });
    google.get("/events", (req, res) => {
      if (req.headers.authorization !== "Bearer new-access-key") return void res.status(401).json({ error: "unauthorized" });
      res.json({
        items: [{ id: "1", summary: "Standup", start: { dateTime: "2026-09-28T14:00:00Z" }, end: { dateTime: "2026-09-28T14:30:00Z" } }]
      });
    });
    await new Promise<void>((resolve) => {
      server = google.listen(0, "127.0.0.1", () => resolve());
    });
    const base = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
    ENV.OAUTH_GOOGLE_TOKEN_URL = `${base}/token`;
    ENV.CALENDAR_GOOGLE_EVENTS_URL = `${base}/events`;
    Object.assign(process.env, ENV);
    app = await freshApp();
    ({ owner, accountId } = await workspace(app));
  });
  beforeEach(() => {
    Object.assign(process.env, ENV);
    trouble = null;
    said = [];
    for (const level of ["log", "info", "warn", "error"] as const)
      vi.spyOn(console, level).mockImplementation((...words: unknown[]) => void said.push(words.map(String).join(" ")));
    calendarEventCache.clear(accountId);
    managerOf(app).main.saveCalendarConnection({
      accountId,
      provider: "google",
      email: "dana@example.com",
      refreshToken: REFRESH,
      accessToken: "old-access-key",
      expiresAt: Date.now() - HOUR
    });
  });
  afterEach(() => {
    vi.restoreAllMocks();
    for (const name of Object.keys(ENV)) {
      if (before[name] === undefined) delete process.env[name];
      else process.env[name] = before[name];
    }
  });
  afterAll(() => {
    server.closeAllConnections();
    server.close();
    removeTempDirs();
  });

  const row = () => managerOf(app).main.calendarConnection(accountId, "google");
  const read = async () => (await owner.get(EVENTS).expect(200)).body as { events: Array<{ title: string }>; failed: string[] };
  const connected = async () => (await owner.get("/api/calendar/status").expect(200)).body.providers.google.connected as boolean;

  it.each<[string, () => void]>([
    // nothing listens on port 1
    ["Google can't be reached", () => void (process.env.OAUTH_GOOGLE_TOKEN_URL = "http://127.0.0.1:1/token")],
    [
      "Google answers too late",
      () => {
        // the real deadline, only shorter while it lasts, against a server that never answers
        const deadline = AbortSignal.timeout.bind(AbortSignal);
        vi.spyOn(AbortSignal, "timeout").mockImplementation((ms) => deadline(trouble ? 100 : ms));
        trouble = () => undefined;
      }
    ],
    ["Google answers 500 with a page", () => void (trouble = (res) => res.status(500).send("<h1>Server error</h1>"))],
    [
      "Google answers 503 with an error of its own kind",
      () => void (trouble = (res) => res.status(503).json({ error: { code: 503, status: "UNAVAILABLE" } }))
    ],
    ["Google has been asked too often", () => void (trouble = (res) => res.status(429).json({ error: "rate_limit_exceeded" }))],
    [
      "Google says it is busy",
      () =>
        void (trouble = (res) => res.status(400).json({ error: "temporarily_unavailable", error_description: "invalid_grant? No, busy." }))
    ],
    ["Google answers without a key", () => void (trouble = (res) => res.json({}))],
    // the server's setup, not the person's connection
    [
      "BuildFlow's own client id or secret is wrong",
      () =>
        void (trouble = (res) =>
          res.status(401).json({ error: "invalid_client", error_description: "The provided client secret is wrong." }))
    ],
    ["BuildFlow has no client id", () => void delete process.env.GOOGLE_CLIENT_ID]
  ])("stays connected when %s, says so, and works again by itself", async (_what, breakIt) => {
    const saved = row();
    breakIt();
    expect(await read()).toMatchObject({ events: [], failed: ["google"] });
    expect(row()).toEqual(saved);
    expect(await connected()).toBe(true);

    // over: the next read needs nothing from the person
    Object.assign(process.env, ENV);
    trouble = null;
    const next = await read();
    expect(next.events.map((event) => event.title)).toEqual(["Standup"]);
    expect(next.failed).toEqual([]);
    expect(row()).toMatchObject({ refreshToken: REFRESH, accessToken: "new-access-key" });
    expect(said.join("\n")).not.toMatch(/refresh-key|access-key|client-secret/);
  });

  it("is disconnected when Google refuses the refresh key", async () => {
    trouble = (res) => res.status(400).json({ error: "invalid_grant", error_description: "Token has been expired or revoked." });
    expect(await read()).toMatchObject({ events: [], failed: [] });
    expect(row()).toBeUndefined();
    expect(await connected()).toBe(false);
    expect(said.join("\n")).not.toMatch(/refresh-key|access-key|client-secret/);
  });
});
