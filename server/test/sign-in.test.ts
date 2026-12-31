/**
 * Safer sign-in, asked through the real routes: every way in with a second step on, and nothing of the workspace before it.
 */
import express from "express";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import request from "supertest";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../src/app.js";
import { SESSION_COOKIE } from "../src/auth.js";
import { BuildFlowStore } from "../src/database.js";
import { codeAt, fromBase32, stepAt } from "../src/features/sign-in/codes.js";
import { onSignInEvent, type SignInEvent } from "../src/features/sign-in/events.js";
import { TICKET_COOKIE } from "../src/features/sign-in/service.js";
import { ROUTE_POLICY } from "../src/permissions.js";

type App = Awaited<ReturnType<typeof createApp>>;
type Agent = ReturnType<typeof request.agent>;

const PASSWORD = "correct horse battery 9";
const NEXT_PASSWORD = "another long sentence 7";
const EMAIL = "sam@rivera.example";
const PHONE =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 19_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/19.1 Mobile/15E148 Safari/604.1";
const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;

let app: App;
let dataFile = "";
let events: SignInEvent[] = [];
let stopListening = () => {};
let logged: string[] = [];

beforeEach(async () => {
  // only the clock: supertest needs its real timers
  vi.useFakeTimers({ toFake: ["Date"], now: Date.UTC(2027, 0, 4, 15, 0, 5) });
  process.env.BUILDFLOW_SECRET = "a test secret, not a real one";
  dataFile = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "buildflow-sign-in-")), "test.sqlite");
  app = await createApp({ dataFile, reset: true });
  events = [];
  stopListening = onSignInEvent((event) => events.push(event));
  logged = [];
  for (const method of ["log", "warn", "error"] as const)
    vi.spyOn(console, method).mockImplementation((...parts) => void logged.push(parts.join(" ")));
});
afterEach(() => {
  stopListening();
  vi.restoreAllMocks();
  vi.useRealTimers();
  delete process.env.BUILDFLOW_SECRET;
});

const pass = (ms: number) => vi.setSystemTime(Date.now() + ms);
/** What the phone shows now. */
const phone = (key: string) => codeAt(fromBase32(key), stepAt(Date.now()));
/** What the phone shows in the next half minute, for a second code. */
const nextPhone = (key: string) => (pass(30_000), phone(key));
const wrong = (key: string) => {
  const near = [-1, 0, 1].map((step) => codeAt(fromBase32(key), stepAt(Date.now()) + step));
  return ["111111", "222222", "333333", "444444"].find((code) => !near.includes(code))!;
};
const cookiesOf = (res: request.Response) => ([] as string[]).concat(res.headers["set-cookie"] ?? []);
const cookie = (res: request.Response, name: string) =>
  cookiesOf(res)
    .find((line) => line.startsWith(`${name}=`))
    ?.split(";")[0]
    .slice(name.length + 1);

async function signUp(email = EMAIL): Promise<Agent> {
  const agent = request.agent(app);
  await agent
    .post("/api/auth/signup")
    .send({ email, password: PASSWORD, name: "Sam Rivera", orgName: "Rivera Paving", acceptTerms: true })
    .expect(201);
  return agent;
}
async function turnOn(agent: Agent, proof = PASSWORD): Promise<{ key: string; backupCodes: string[] }> {
  const { key } = (await agent.post("/api/me/security/two-step/start").send({ proof }).expect(200)).body;
  const { backupCodes } = (
    await agent
      .post("/api/me/security/two-step/confirm")
      .send({ code: phone(key) })
      .expect(200)
  ).body;
  pass(30_000);
  return { key, backupCodes };
}
const logIn = (agent: Agent, password = PASSWORD, email = EMAIL, more = {}) =>
  agent.post("/api/auth/login").send({ email, password, ...more });
const secondStep = (agent: Agent, code: string) => agent.post("/api/auth/second-step").send({ code });
const inside = (agent: Agent) => agent.get("/api/bootstrap").then((res) => res.status === 200);

describe("turning the second step on", () => {
  it("counts only after a code from the phone, and shows the backup codes once", async () => {
    const sam = await signUp();
    const first = (await sam.get("/api/me/security").expect(200)).body;
    expect(first).toMatchObject({
      demo: false,
      email: EMAIL,
      proof: "password",
      provider: null,
      twoStep: { on: false, backupCodesLeft: 0, keyLocked: true },
      macs: 0
    });

    await sam.post("/api/me/security/two-step/start").send({}).expect(400);
    await sam.post("/api/me/security/two-step/start").send({ proof: "not it" }).expect(400);
    const started = await sam.post("/api/me/security/two-step/start").send({ proof: PASSWORD }).expect(200);
    const { key, uri } = started.body;
    expect(started.headers["cache-control"]).toBe("no-store");
    expect(uri).toContain(`secret=${key}`);

    // shown, not confirmed: signing in still needs one step
    expect((await logIn(request.agent(app))).status).toBe(200);
    expect(
      (
        await sam
          .post("/api/me/security/two-step/confirm")
          .send({ code: wrong(key) })
          .expect(400)
      ).body.code
    ).toBe("wrong_code");
    expect((await sam.get("/api/me/security")).body.twoStep.on).toBe(false);

    const confirmed = (
      await sam
        .post("/api/me/security/two-step/confirm")
        .send({ code: phone(key) })
        .expect(200)
    ).body;
    expect(confirmed.backupCodes).toHaveLength(8);
    expect(confirmed.status.twoStep).toMatchObject({ on: true, backupCodesLeft: 8, keyLocked: true });
    // the status, asked again, holds neither the codes nor the key
    const later = JSON.stringify((await sam.get("/api/me/security")).body);
    expect(later).not.toContain(key);
    for (const code of confirmed.backupCodes) expect(later).not.toContain(code);
    expect((await sam.post("/api/me/security/two-step/start").send({ proof: PASSWORD }).expect(409)).body.code).toBe("second_step_is_on");
    expect(await inside(sam)).toBe(true);
  });

  it("starts again when the key was shown too long ago", async () => {
    const sam = await signUp();
    const { key } = (await sam.post("/api/me/security/two-step/start").send({ proof: PASSWORD })).body;
    pass(31 * MINUTE);
    expect(
      (
        await sam
          .post("/api/me/security/two-step/confirm")
          .send({ code: phone(key) })
          .expect(409)
      ).body.code
    ).toBe("start_again");
  });

  it("keeps neither the key nor the codes readable in the file, and says so when it has no secret to lock the key with", async () => {
    const sam = await signUp();
    const { key, backupCodes } = await turnOn(sam);
    let file = fs.readFileSync(dataFile).toString("latin1");
    expect(file).not.toContain(key);
    for (const code of backupCodes) for (const form of [code, code.replace("-", "")]) expect(file).not.toContain(form);

    delete process.env.BUILDFLOW_SECRET;
    const kim = await signUp("kim@rivera.example");
    const { key: open } = await turnOn(kim);
    expect((await kim.get("/api/me/security")).body.twoStep.keyLocked).toBe(false);
    file = fs.readFileSync(dataFile).toString("latin1");
    expect(file).toContain(open);
    // a secret arrives: the next code locks it
    process.env.BUILDFLOW_SECRET = "a test secret, not a real one";
    const again = request.agent(app);
    await logIn(again, PASSWORD, "kim@rivera.example").expect(401);
    await secondStep(again, phone(open)).expect(200);
    expect((await again.get("/api/me/security")).body.twoStep.keyLocked).toBe(true);
  });
});

describe("between the first step and the second", () => {
  it("opens nothing: not one route of the program", async () => {
    await turnOn(await signUp());
    const thief = request.agent(app);
    const first = await logIn(thief).expect(401);
    expect(first.body).toEqual({ code: "second_step", error: expect.any(String) });
    expect(cookie(first, SESSION_COOKIE)).toBeUndefined();
    const ticket = cookie(first, TICKET_COOKIE)!;
    expect(cookiesOf(first).find((line) => line.startsWith(TICKET_COOKIE))).toMatch(/HttpOnly/);

    const doors = Object.entries(ROUTE_POLICY).filter(([, policy]) => policy !== "public");
    expect(doors.length).toBeGreaterThan(100);
    const open: string[] = [];
    for (const [door, policy] of doors) {
      const [method, route] = door.split(" ");
      const url = route.replace(/:\w+/g, "x");
      // the ticket as the cookie it is, and passed off as the one it isn't
      for (const value of [
        `${TICKET_COOKIE}=${ticket}`,
        `${SESSION_COOKIE}=${ticket}`,
        `${TICKET_COOKIE}=${ticket}; ${SESSION_COOKIE}=${ticket}`
      ]) {
        const res = await request(app)
          [method.toLowerCase() as "get"](url)
          .set("Cookie", value)
          .send(method === "GET" ? undefined : {});
        // the few a stranger may call answer the same with a ticket as without anything
        if (res.status === 401) continue;
        const stranger = await request(app)
          [method.toLowerCase() as "get"](url)
          .send(method === "GET" ? undefined : {});
        if (typeof policy === "object" && stranger.status === res.status) continue;
        open.push(`${door} answered ${res.status}`);
      }
    }
    expect(open).toEqual([]);

    // the public ones that look at the login themselves
    await thief.get("/api/auth/me").expect(401);
    await thief.patch("/api/auth/account").send({ name: "Not Sam" }).expect(401);
    await thief.post("/api/auth/verify/request").send({}).expect(401);
    expect(Object.keys((await thief.get("/api/auth/second-step").expect(200)).body)).toEqual(["lostPhoneReadyAt"]);
  }, 60_000);

  it("ends after ten minutes, and when the password changes", async () => {
    const sam = await signUp();
    const { key } = await turnOn(sam);
    const slow = request.agent(app);
    await logIn(slow).expect(401);
    pass(10 * MINUTE + 1000);
    expect((await secondStep(slow, phone(key)).expect(401)).body.code).toBe("second_step_over");

    const thief = request.agent(app);
    await logIn(thief).expect(401);
    await sam.post("/api/me/security/password").send({ proof: PASSWORD, password: NEXT_PASSWORD }).expect(200);
    expect((await secondStep(thief, phone(key)).expect(401)).body.code).toBe("second_step_over");
    await request(app).get("/api/auth/second-step").expect(401);
    await request(app)
      .post("/api/auth/second-step")
      .send({ code: phone(key) })
      .expect(401);
  });
});

describe("the second step", () => {
  it("lets somebody in with a code from the phone, and keeps what they chose in the first step", async () => {
    const { key } = await turnOn(await signUp());
    const agent = request.agent(app);
    await logIn(agent, PASSWORD, EMAIL, { remember: false }).expect(401);
    const done = await secondStep(agent, ` ${phone(key).slice(0, 3)} ${phone(key).slice(3)} `).expect(200);
    expect(done.body).toMatchObject({ account: { email: EMAIL }, org: { name: "Rivera Paving" }, demo: false });
    expect(JSON.stringify(done.body)).not.toMatch(/scrypt|passwordHash|secret/i);
    const session = cookiesOf(done).find((line) => line.startsWith(SESSION_COOKIE))!;
    expect(session).not.toMatch(/Max-Age|Expires/); // "keep me signed in" was off
    expect(await inside(agent)).toBe(true);
    // the ticket is gone with it
    await agent.get("/api/auth/second-step").expect(401);
  });

  it("takes a code once, also when two ask at the same moment", async () => {
    const { key } = await turnOn(await signUp());
    const [one, two] = [request.agent(app), request.agent(app)];
    await logIn(one).expect(401);
    await logIn(two).expect(401);
    const code = phone(key);
    const answers = await Promise.all([secondStep(one, code), secondStep(two, code)]);
    expect(answers.map((res) => res.status).sort()).toEqual([200, 400]);
    expect(answers.find((res) => res.status === 400)!.body.code).toBe("used_code");
    expect([await inside(one), await inside(two)].filter(Boolean)).toHaveLength(1);
  });

  it("takes each backup code once", async () => {
    const sam = await signUp();
    const { backupCodes } = await turnOn(sam);
    const agent = request.agent(app);
    await logIn(agent).expect(401);
    await secondStep(agent, backupCodes[0].toLowerCase().replace("-", " ")).expect(200);
    expect((await sam.get("/api/me/security")).body.twoStep.backupCodesLeft).toBe(7);
    const again = request.agent(app);
    await logIn(again).expect(401);
    expect((await secondStep(again, backupCodes[0]).expect(400)).body.code).toBe("wrong_code");
    await secondStep(again, backupCodes[1]).expect(200);
  });

  it("stops guessing: per login, whatever address it comes from, and tells the owner of the login", async () => {
    const sam = await signUp();
    const { key, backupCodes } = await turnOn(sam);
    const thief = request.agent(app);
    await logIn(thief).expect(401);
    for (let i = 0; i < 5; i += 1) await secondStep(thief, wrong(key)).expect(400);
    const locked = await secondStep(thief, phone(key)).expect(429);
    expect(locked.body.code).toBe("too_many_tries");
    expect(Number(locked.headers["retry-after"])).toBeGreaterThan(0);
    // another browser is stopped too: it is the login that is counted
    const other = request.agent(app);
    await logIn(other).expect(401);
    await secondStep(other, phone(key)).expect(429);
    await secondStep(other, backupCodes[0]).expect(429);
    expect(events.filter((event) => event.kind === "second-step-locked")).toHaveLength(1);
    expect(logged.join("\n")).toContain("Somebody tried to sign in to your BuildFlow account");
    pass(16 * MINUTE);
    await logIn(other).expect(401);
    await secondStep(other, phone(key)).expect(200);
    // whoever was signed in stayed signed in
    expect(await inside(sam)).toBe(true);
  });

  it("doesn't fall for many tries sent at the same moment", async () => {
    const { key } = await turnOn(await signUp());
    const ticket = cookie(await logIn(request.agent(app)).expect(401), TICKET_COOKIE);
    const server = http.createServer(app).listen(0);
    try {
      const url = `http://127.0.0.1:${(server.address() as { port: number }).port}/api/auth/second-step`;
      const headers = { "Content-Type": "application/json", Cookie: `${TICKET_COOKIE}=${ticket}` };
      const body = JSON.stringify({ code: wrong(key) });
      const answers = await Promise.all(
        Array.from({ length: 25 }, () => fetch(url, { method: "POST", headers, body }).then((res) => res.status))
      );
      expect(answers.filter((status) => status === 400).length).toBeLessThanOrEqual(10);
      expect(answers.filter((status) => status === 429).length).toBeGreaterThanOrEqual(15);
    } finally {
      server.close();
    }
  });

  it("gives out only so many tries a day for codes off the phone, and still takes a backup code", async () => {
    const { key, backupCodes } = await turnOn(await signUp());
    const thief = request.agent(app);
    let tried = 0;
    let stopped = "";
    for (let i = 0; i < 80 && !stopped; i += 1) {
      const entry = await logIn(thief);
      if (entry.status === 401) {
        const res = await secondStep(thief, wrong(key));
        if (res.status === 400) tried += 1;
        if (res.body.error?.includes("or use a spare code")) stopped = res.body.error;
      }
      pass(4 * MINUTE);
    }
    expect(tried).toBeLessThanOrEqual(40);
    expect(stopped).toMatch(/^Too many tries\. Try again in .+, or use a spare code\.$/);
    pass(16 * MINUTE);
    await logIn(thief).expect(401);
    await secondStep(thief, backupCodes[3]).expect(200);
  }, 60_000);

  it("still takes a backup code when the server lost the secret the key was locked with", async () => {
    const { key, backupCodes } = await turnOn(await signUp());
    process.env.BUILDFLOW_SECRET = "a different one";
    const agent = request.agent(app);
    await logIn(agent).expect(401);
    expect((await secondStep(agent, phone(key)).expect(503)).body.code).toBe("codes_unreadable");
    await secondStep(agent, backupCodes[0]).expect(200);
  });
});

describe("after a password reset", () => {
  it("asks for the second step too, and signs every device out", async () => {
    const sam = await signUp();
    const { key } = await turnOn(sam);
    const token = (await request(app).post("/api/auth/reset/request").send({ email: EMAIL }).expect(200)).body.debugToken;
    const agent = request.agent(app);
    const reset = await agent.post("/api/auth/reset").send({ token, password: NEXT_PASSWORD }).expect(401);
    expect(reset.body.code).toBe("second_step");
    expect(cookie(reset, SESSION_COOKIE)).toBeUndefined();
    expect(await inside(agent)).toBe(false);
    expect(await inside(sam)).toBe(false);
    await secondStep(agent, phone(key)).expect(200);
    expect(await inside(agent)).toBe(true);
    expect((await agent.get("/api/me/security")).body.password.changedAt).toBeTruthy();
    await logIn(request.agent(app), PASSWORD).expect(401);
  });

  it("signs in at once, as before, without a second step", async () => {
    await signUp();
    const token = (await request(app).post("/api/auth/reset/request").send({ email: EMAIL })).body.debugToken;
    const agent = request.agent(app);
    expect((await agent.post("/api/auth/reset").send({ token, password: NEXT_PASSWORD }).expect(200)).body.account.email).toBe(EMAIL);
    expect(await inside(agent)).toBe(true);
  });
});

describe("changing the password", () => {
  it("asks for the old one, signs the other devices out at once, and sends a mail", async () => {
    const sam = await signUp();
    const other = request.agent(app);
    await logIn(other).expect(200);
    const change = (body: object) => sam.post("/api/me/security/password").send(body);
    expect((await change({ password: NEXT_PASSWORD }).expect(400)).body).toMatchObject({ code: "wrong_password", field: "proof" });
    expect((await change({ proof: "not it", password: NEXT_PASSWORD }).expect(400)).body.code).toBe("wrong_password");
    expect((await change({ proof: PASSWORD, password: "short" }).expect(400)).body).toMatchObject({
      code: "weak_password",
      field: "password"
    });
    expect((await change({ proof: PASSWORD, password: PASSWORD }).expect(400)).body.code).toBe("same_password");
    expect(await inside(other)).toBe(true);

    const reset = (await request(app).post("/api/auth/reset/request").send({ email: EMAIL })).body.debugToken;
    const changed = (await change({ proof: PASSWORD, password: NEXT_PASSWORD }).expect(200)).body;
    expect(changed.status.devices).toHaveLength(1);
    expect(await inside(sam)).toBe(true);
    expect(await inside(other)).toBe(false);
    expect(logged.join("\n")).toContain("Your BuildFlow password was changed");
    // a reset link that was still lying around is dead
    await request(app).post("/api/auth/reset").send({ token: reset, password: "yet another sentence 5" }).expect(400);
    await logIn(request.agent(app), PASSWORD).expect(401);
    await logIn(request.agent(app), NEXT_PASSWORD).expect(200);
  });

  it("can't be used to guess the password", async () => {
    const sam = await signUp();
    for (let i = 0; i < 5; i += 1)
      await sam
        .post("/api/me/security/password")
        .send({ proof: `guess ${i}`, password: NEXT_PASSWORD })
        .expect(400);
    await sam.post("/api/me/security/password").send({ proof: PASSWORD, password: NEXT_PASSWORD }).expect(429);
    // the same count for everything that asks for it
    await sam.post("/api/me/security/two-step/start").send({ proof: PASSWORD }).expect(429);
    pass(16 * MINUTE);
    await sam.post("/api/me/security/password").send({ proof: PASSWORD, password: NEXT_PASSWORD }).expect(200);
  });
});

describe("another email address", () => {
  const change = (agent: Agent, body: object) => agent.patch("/api/auth/account").send(body);

  it("asks who is changing it: it would be a way around the password and the second step", async () => {
    const sam = await signUp();
    const { key } = await turnOn(sam);
    // an unlocked computer: signed in, but nobody there knows the password
    expect((await change(sam, { email: "thief@elsewhere.example" }).expect(400)).body).toMatchObject({ field: "proof" });
    expect((await change(sam, { email: "thief@elsewhere.example", proof: "a guess" }).expect(400)).body.code).toBe("wrong_password");
    expect((await sam.get("/api/me/security")).body.email).toBe(EMAIL);
    expect((await request(app).post("/api/auth/reset/request").send({ email: "thief@elsewhere.example" })).body.debugToken).toBeUndefined();

    // the name alone asks for nothing, as before
    await change(sam, { name: "Sam R. Rivera", email: EMAIL }).expect(200);

    logged = [];
    await change(sam, { email: "sam@new.example", proof: PASSWORD }).expect(200);
    expect(events.at(-1)).toMatchObject({ kind: "email-changed" });
    expect(logged.join("\n")).toMatch(/To: +sam@rivera\.example\n +Subject: Your BuildFlow email was changed/);
    // the second step goes with the login, not with the address
    const other = request.agent(app);
    await logIn(other, PASSWORD, "sam@new.example").expect(401);
    await secondStep(other, phone(key)).expect(200);
  });

  it("ends what was on its way to the old address", async () => {
    const sam = await signUp();
    await turnOn(sam);
    const { debugToken } = (await request(app).post("/api/auth/reset/request").send({ email: EMAIL }).expect(200)).body;
    expect(debugToken).toBeTruthy();
    const thief = request.agent(app);
    await logIn(thief).expect(401);
    const { debugToken: start } = (await thief.post("/api/auth/second-step/lost").send({}).expect(200)).body;
    await thief.post("/api/auth/lost-phone/start").send({ token: start }).expect(200);
    await change(sam, { email: "sam@new.example", proof: PASSWORD }).expect(200);
    expect((await sam.get("/api/me/security")).body.twoStep).toMatchObject({ on: true, lostPhoneReadyAt: null });
    await request(app).post("/api/auth/reset").send({ token: debugToken, password: NEXT_PASSWORD }).expect(400);
  });
});

describe("turning it off and new backup codes", () => {
  it("ask for the password again", async () => {
    const sam = await signUp();
    const { key, backupCodes } = await turnOn(sam);
    await sam.post("/api/me/security/backup-codes").send({}).expect(400);
    // a code is no password
    await sam
      .post("/api/me/security/two-step/off")
      .send({ proof: phone(key) })
      .expect(400);
    const fresh = (await sam.post("/api/me/security/backup-codes").send({ proof: PASSWORD }).expect(200)).body.backupCodes as string[];
    expect(fresh.filter((code) => backupCodes.includes(code))).toEqual([]);
    const agent = request.agent(app);
    await logIn(agent).expect(401);
    await secondStep(agent, backupCodes[0]).expect(400);
    await secondStep(agent, fresh[0]).expect(200);

    const waiting = request.agent(app);
    await logIn(waiting).expect(401);
    expect((await sam.post("/api/me/security/two-step/off").send({ proof: PASSWORD }).expect(200)).body.status.twoStep).toMatchObject({
      on: false,
      backupCodesLeft: 0
    });
    // a ticket from before isn't a way in
    await secondStep(waiting, fresh[1]).expect(401);
    await logIn(request.agent(app)).expect(200);
    await sam.post("/api/me/security/backup-codes").send({ proof: PASSWORD }).expect(409);
  });
});

describe("the devices", () => {
  it("are named, with this one marked, and can be signed out one by one or all at once", async () => {
    const sam = await signUp();
    const iphone = request.agent(app);
    await iphone.post("/api/auth/login").set("User-Agent", PHONE).send({ email: EMAIL, password: PASSWORD }).expect(200);
    const third = request.agent(app);
    await logIn(third).expect(200);
    const { devices } = (await sam.get("/api/me/security").expect(200)).body;
    expect(devices).toHaveLength(3);
    expect(devices.map((device: { thisOne: boolean }) => device.thisOne)).toEqual([true, false, false]);
    const phoneRow = devices.find((device: { system: string }) => device.system === "iPhone");
    expect(phoneRow).toMatchObject({ browser: "Safari", kind: "phone", thisOne: false });
    // nothing a list could be used to sign in with
    expect(Object.keys(phoneRow).sort()).toEqual(["browser", "id", "kind", "lastUsedAt", "signedInAt", "system", "thisOne"]);

    expect((await sam.delete(`/api/me/security/devices/${devices[0].id}`).expect(400)).body.code).toBe("this_device");
    await sam.delete(`/api/me/security/devices/${phoneRow.id}`).expect(200);
    expect(await inside(iphone)).toBe(false);
    expect(await inside(third)).toBe(true);
    await sam.delete(`/api/me/security/devices/${phoneRow.id}`).expect(404);
    expect((await sam.delete("/api/me/security/devices").expect(200)).body).toMatchObject({
      signedOut: 1,
      status: { devices: [{ thisOne: true }] }
    });
    expect(await inside(third)).toBe(false);
    expect(await inside(sam)).toBe(true);
  });

  it("are your own: nobody signs out somebody else's", async () => {
    const sam = await signUp();
    const kim = await signUp("kim@rivera.example");
    const kims = (await kim.get("/api/me/security")).body.devices[0].id;
    await sam.delete(`/api/me/security/devices/${kims}`).expect(404);
    await sam.delete("/api/me/security/devices").expect(200);
    expect(await inside(kim)).toBe(true);
  });

  it("don't count one browser twice", async () => {
    const sam = await signUp();
    await logIn(sam).expect(200);
    await logIn(sam).expect(200);
    expect((await sam.get("/api/me/security")).body.devices).toHaveLength(1);
  });

  it("leave the demo's session alone, which the page may still be loading behind the sign-in form", async () => {
    await signUp();
    const agent = request.agent(app);
    const demo = cookie(await agent.post("/api/auth/demo").expect(200), SESSION_COOKIE);
    await logIn(agent).expect(200);
    await request(app).get("/api/bootstrap").set("Cookie", `${SESSION_COOKIE}=${demo}`).expect(200);
    // the one they signed up on, and this one
    expect((await agent.get("/api/me/security")).body.devices).toHaveLength(2);
  });

  it("hear it at once: the open page's live feed ends", async () => {
    const sam = await signUp();
    const other = request.agent(app);
    const token = cookie(await logIn(other).expect(200), SESSION_COOKIE);
    const server = http.createServer(app).listen(0);
    try {
      const port = (server.address() as { port: number }).port;
      const heard = await new Promise<string>((resolve, reject) => {
        let text = "";
        http
          .get({ port, path: "/api/schedule/events", headers: { Cookie: `${SESSION_COOKIE}=${token}` } }, (res) => {
            res.on("data", (part) => {
              text += part;
              if (text.includes("event: hello") && !text.includes("signed-out") && !asked) {
                asked = true;
                sam.delete("/api/me/security/devices").expect(200).catch(reject);
              }
            });
            res.on("end", () => resolve(text));
          })
          .on("error", reject);
        let asked = false;
      });
      expect(heard).toContain("event: signed-out");
    } finally {
      server.close();
    }
  });

  it("show when they were last used, to the hour", async () => {
    const sam = await signUp();
    const start = (await sam.get("/api/me/security")).body.devices[0].lastUsedAt;
    pass(30 * MINUTE);
    expect((await sam.get("/api/me/security")).body.devices[0].lastUsedAt).toBe(start);
    pass(40 * MINUTE);
    expect((await sam.get("/api/me/security")).body.devices[0].lastUsedAt).toBe(new Date().toISOString());
  });
});

describe("without phone and backup codes", () => {
  async function ask(agent: Agent) {
    await logIn(agent).expect(401);
    return (await agent.post("/api/auth/second-step/lost").send({}).expect(200)).body.debugToken as string;
  }
  const start = (token: string) => request(app).post("/api/auth/lost-phone/start").send({ token });

  it("needs the first step, the link in the mail, and three days", async () => {
    const sam = await signUp();
    await turnOn(sam);
    await request(app).post("/api/auth/second-step/lost").send({}).expect(401);
    const agent = request.agent(app);
    const token = await ask(agent);
    // asked for, nothing started
    expect((await agent.get("/api/auth/second-step")).body.lostPhoneReadyAt).toBeNull();
    const started = (await start(token).expect(200)).body;
    expect(Date.parse(started.lostPhoneReadyAt) - Date.now()).toBe(3 * DAY);
    await start(token).expect(400); // once
    expect((await sam.get("/api/me/security")).body.twoStep.lostPhoneReadyAt).toBe(started.lostPhoneReadyAt);

    pass(3 * DAY - MINUTE);
    await logIn(agent).expect(401);
    pass(2 * MINUTE);
    // the password is still needed
    await logIn(agent, "not it").expect(401);
    expect(await inside(agent)).toBe(false);
    await logIn(agent).expect(200);
    expect(await inside(agent)).toBe(true);
    expect((await agent.get("/api/me/security")).body.twoStep).toMatchObject({ on: false, lostPhoneReadyAt: null, backupCodesLeft: 0 });
    expect(events).toContainEqual(expect.objectContaining({ kind: "second-step-off", because: "lost-phone" }));
  });

  it("is over a week later", async () => {
    await turnOn(await signUp());
    const agent = request.agent(app);
    await start(await ask(agent)).expect(200);
    pass(10 * DAY + MINUTE);
    await logIn(agent).expect(401);
    expect((await agent.get("/api/auth/second-step")).body.lostPhoneReadyAt).toBeNull();
  });

  it("is stopped by a sign-in with a code, by the mail, on the Security page, and by a new password", async () => {
    const sam = await signUp();
    const { key } = await turnOn(sam);
    const ways: Array<[string, (stopToken: string) => Promise<unknown>]> = [
      [
        "a code",
        async () => {
          const owner = request.agent(app);
          await logIn(owner, password).expect(401);
          await secondStep(owner, phone(key)).expect(200);
        }
      ],
      [
        "the mail",
        async (token) => {
          await request(app).post("/api/auth/lost-phone/stop").send({ token }).expect(200);
          await request(app).post("/api/auth/lost-phone/stop").send({ token }).expect(400);
        }
      ],
      ["the page", () => sam.post("/api/me/security/lost-phone/stop").send({}).expect(200)],
      [
        "a new password",
        async () => {
          await sam.post("/api/me/security/password").send({ proof: password, password: NEXT_PASSWORD }).expect(200);
          password = NEXT_PASSWORD;
        }
      ]
    ];
    let password = PASSWORD;
    for (const [name, stop] of ways) {
      pass(2 * 60 * MINUTE); // past the limits on asking
      const thief = request.agent(app);
      await logIn(thief, password).expect(401);
      const token = (await thief.post("/api/auth/second-step/lost").send({}).expect(200)).body.debugToken;
      const stopToken = (await start(token).expect(200)).body.debugToken;
      await stop(stopToken);
      pass(4 * DAY);
      expect((await logIn(thief, password)).status, name).toBe(401);
    }
  });
});

describe("with Google", () => {
  /* a stand-in provider, as in oauth.test.ts */
  let provider: http.Server;
  let base = "";
  const issuedNonces = new Map<string, string>();
  beforeAll(async () => {
    const idp = express();
    idp.use(express.urlencoded({ extended: false }));
    idp.get("/authorize", (req, res) => {
      const code = `code-${issuedNonces.size + 1}`;
      issuedNonces.set(code, String(req.query.nonce));
      res.redirect(`${req.query.redirect_uri}?code=${code}&state=${req.query.state}`);
    });
    idp.post("/token", (req, res) => {
      const claims = {
        iss: "https://accounts.google.com",
        aud: "test-client",
        sub: "sub-1",
        email: "dana@asphalt.example",
        email_verified: true,
        name: "Dana Brooks"
      };
      const body = { ...claims, nonce: issuedNonces.get(String(req.body.code)), exp: Math.floor(Date.now() / 1000) + 300 };
      res.json({ id_token: `e30.${Buffer.from(JSON.stringify(body)).toString("base64url")}.sig`, token_type: "Bearer" });
    });
    await new Promise<void>((resolve) => (provider = idp.listen(0, () => resolve())));
    base = `http://127.0.0.1:${(provider.address() as { port: number }).port}`;
    Object.assign(process.env, {
      GOOGLE_CLIENT_ID: "test-client",
      GOOGLE_CLIENT_SECRET: "test-only",
      OAUTH_GOOGLE_AUTHORIZE_URL: `${base}/authorize`,
      OAUTH_GOOGLE_TOKEN_URL: `${base}/token`,
      BUILDFLOW_API_URL: "http://api.test"
    });
  });
  afterAll(() => {
    provider.close();
    for (const name of [
      "GOOGLE_CLIENT_ID",
      "GOOGLE_CLIENT_SECRET",
      "OAUTH_GOOGLE_AUTHORIZE_URL",
      "OAUTH_GOOGLE_TOKEN_URL",
      "BUILDFLOW_API_URL"
    ])
      delete process.env[name];
  });
  async function withGoogle(agent: Agent, mode: "login" | "signup") {
    const begin = await agent.get(`/api/auth/oauth/google/start?mode=${mode}&terms=1&returnTo=http://localhost:5432`).expect(302);
    const back = new URL((await fetch(begin.headers.location, { redirect: "manual" })).headers.get("location")!);
    return agent.get(`${back.pathname}${back.search}`).expect(302);
  }

  it("asks for the second step too; and a login without a password shows a code instead", async () => {
    const dana = request.agent(app);
    await withGoogle(dana, "signup");
    const status = (await dana.get("/api/me/security").expect(200)).body;
    expect(status).toMatchObject({ provider: "google", proof: "just-signed-in", password: { has: false, changedAt: null } });

    // too long ago to count as proof
    pass(20 * MINUTE);
    expect((await dana.get("/api/me/security")).body.proof).toBe("sign-in-again");
    expect((await dana.post("/api/me/security/two-step/start").send({}).expect(403)).body.code).toBe("sign_in_again");
    await withGoogle(dana, "login");
    const { key, backupCodes } = await turnOn(dana, "");

    const back = request.agent(app);
    const landed = await withGoogle(back, "login");
    expect(landed.headers.location).toBe("http://localhost:5432/?oauth=second-step#create-account");
    expect(cookie(landed, SESSION_COOKIE)).toBeUndefined();
    expect(await inside(back)).toBe(false);
    await secondStep(back, phone(key)).expect(200);
    expect(await inside(back)).toBe(true);
    expect(events.at(-1)).toMatchObject({ kind: "signed-in", way: "google" });

    // from here on a code is the proof, however fresh the sign-in is
    expect((await back.get("/api/me/security")).body.proof).toBe("code");
    await back.post("/api/me/security/two-step/off").send({}).expect(400);
    // setting a first password: a code, once
    await back.post("/api/me/security/password").send({ proof: backupCodes[0], password: NEXT_PASSWORD }).expect(200);
    const now = (await back.get("/api/me/security")).body;
    expect(now).toMatchObject({ proof: "password", password: { has: true } });
    await back
      .post("/api/me/security/two-step/off")
      .send({ proof: nextPhone(key) })
      .expect(400);
    await back.post("/api/me/security/two-step/off").send({ proof: NEXT_PASSWORD }).expect(200);
  });
});

describe("with an invite", () => {
  it("is no way around the second step: an invite makes a new login, or none", async () => {
    const ana = await signUp("ana@ortiz.example");
    await ana
      .post("/api/team/invites")
      .send({ invites: [{ email: EMAIL, permission: "member" }] })
      .expect(201);
    // the link's token is only in the mail: a fresh one from the store, as in api.test.ts
    const main = app.locals.storeManager.main as BuildFlowStore;
    const [{ id, orgId }] = main.all<{ id: string; orgId: string }>("SELECT id, orgId FROM invites");
    const { token } = main.refreshInvite(id, orgId, DAY)!;
    // the invite was sent first, the login and its second step came later
    await turnOn(await signUp());
    const agent = request.agent(app);
    const joined = await agent
      .post("/api/auth/invite/accept")
      .send({ token, name: "Sam Rivera", password: NEXT_PASSWORD, acceptTerms: true })
      .expect(409);
    expect(joined.body.code).toBe("email_taken");
    expect(cookie(joined, SESSION_COOKIE)).toBeUndefined();
    expect(await inside(agent)).toBe(false);
    // and the password is still the old one
    await logIn(request.agent(app), NEXT_PASSWORD).expect(401);
    expect((await logIn(request.agent(app))).body.code).toBe("second_step");
  });
});

describe("the shared demo login", () => {
  it("can't be changed by anybody, also where the demo isn't locked", async () => {
    const demo = request.agent(app);
    await demo.post("/api/auth/demo").send({}).expect(200);
    expect(await inside(demo)).toBe(true);
    const seen = (await demo.get("/api/me/security").expect(200)).body;
    expect(seen).toMatchObject({ demo: true, devices: [], macs: 0 });
    for (const [method, url, body] of [
      ["post", "two-step/start", { proof: "buildflow-demo" }],
      ["post", "two-step/confirm", { code: "123456" }],
      ["post", "two-step/off", { proof: "buildflow-demo" }],
      ["post", "backup-codes", { proof: "buildflow-demo" }],
      ["post", "password", { proof: "buildflow-demo", password: NEXT_PASSWORD }],
      ["post", "lost-phone/stop", {}],
      ["delete", "devices", {}],
      ["delete", "devices/any", {}]
    ] as const)
      expect((await demo[method](`/api/me/security/${url}`).send(body)).status, url).toBe(403);
    await demo.patch("/api/auth/account").send({ name: "Somebody" }).expect(403);
    await demo.patch("/api/auth/account").send({ email: "mine@example.com" }).expect(403);
    const asked = await request(app).post("/api/auth/reset/request").send({ email: "demo@buildflow.com" }).expect(200);
    expect(asked.body).toEqual({ ok: true });
    expect((await demo.get("/api/auth/me")).body.account).toMatchObject({ email: "demo@buildflow.com" });
    expect(events).toEqual([]); // visitors looking at the demo are no history
  });
});

describe("what is reported and what is logged", () => {
  it("names what happened, and never a code, a key or a password", async () => {
    const sam = await signUp();
    const { key, backupCodes } = await turnOn(sam);
    const agent = request.agent(app);
    await logIn(agent).expect(401);
    const codes = [phone(key)];
    await secondStep(agent, codes[0]).expect(200);
    await agent.post("/api/me/security/password").send({ proof: PASSWORD, password: NEXT_PASSWORD }).expect(200);
    const again = request.agent(app);
    await logIn(again, NEXT_PASSWORD).expect(401);
    await secondStep(again, backupCodes[0]).expect(200);
    await again.delete("/api/me/security/devices").expect(200);
    await again.post("/api/me/security/two-step/off").send({ proof: NEXT_PASSWORD }).expect(200);
    expect(events.map((event) => event.kind)).toEqual([
      "signed-in",
      "second-step-on",
      "signed-in",
      "password-changed",
      "backup-code-used",
      "signed-in",
      "device-signed-out",
      "second-step-off"
    ]);
    const everything = [...logged, JSON.stringify(events)].join("\n");
    for (const secret of [key, PASSWORD, NEXT_PASSWORD, ...codes, ...backupCodes]) expect(everything).not.toContain(secret);
    expect(JSON.stringify(events)).not.toContain(EMAIL);
  });

  it("goes on when a listener fails", async () => {
    const stop = onSignInEvent(() => {
      throw new Error("no room");
    });
    await signUp();
    stop();
    expect(events.map((event) => event.kind)).toEqual(["signed-in"]);
  });
});

describe("people who are signed in today", () => {
  it("stay signed in, and are on the list", async () => {
    // a session as the version before this one wrote it
    const store = await BuildFlowStore.create(dataFile, false);
    const org = store.createOrg("Rivera Paving");
    const account = store.createAccount({ orgId: org.id, email: EMAIL, password: PASSWORD, name: "Sam Rivera" });
    const { token } = store.createSession(account.id, org.id);
    for (const column of ["deviceId", "browser", "system", "deviceKind", "lastUsedAt"])
      store.run(`ALTER TABLE sessions DROP COLUMN ${column}`);
    for (const table of ["account_security", "backup_codes", "second_step_tickets"]) store.run(`DROP TABLE ${table}`);
    store.run("DELETE FROM feature_tables WHERE name LIKE 'sign-in%'");
    store.flush();
    store.close();

    app = await createApp({ dataFile });
    const old = (method: "get" | "post", url: string) =>
      request(app)[method](url).set("Cookie", `${SESSION_COOKIE}=${token}`).set("User-Agent", PHONE);
    await old("get", "/api/bootstrap").expect(200);
    const { devices } = (await old("get", "/api/me/security").expect(200)).body;
    expect(devices).toEqual([
      expect.objectContaining({ thisOne: true, browser: "Safari", system: "iPhone", id: expect.stringMatching(/.{12,}/) })
    ]);
  });

  it("take their second step, codes and tickets with them when their login is deleted", async () => {
    const sam = await signUp();
    await turnOn(sam);
    await logIn(request.agent(app)).expect(401);
    const store = await BuildFlowStore.create(dataFile, false);
    const id = store.get<{ id: string }>("SELECT id FROM accounts WHERE email = ?", [EMAIL])!.id;
    const left = () =>
      ["account_security", "backup_codes", "second_step_tickets", "sessions"].map(
        (table) => store.get<{ n: number }>(`SELECT COUNT(*) AS n FROM ${table} WHERE accountId = ?`, [id])!.n
      );
    expect(left().every((n) => n > 0)).toBe(true);
    store.purgeAccount(id);
    expect(left()).toEqual([0, 0, 0, 0]);
    store.close();
  });
});
