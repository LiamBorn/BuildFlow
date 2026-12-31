/**
 * Safer sign-in: the second step, the backup codes, the list of devices, and changing the password while signed in.
 *
 * THE ONE DOOR. Every sign-in, whatever the first step was, ends in enter(). It opens a session, or, for somebody with a second step,
 * hands out a ticket: a cookie of its own that only finishSecondStep() reads. A ticket is not a session, so nothing that asks for a
 * session (every route of a workspace) has to know that there is a second step.
 *
 * WITHOUT PHONE AND CODES. The first step, a link sent to their own mail, and then three days' wait. The wait can be stopped from that
 * mail, by any sign-in with a code, and on the Security page of a device that is still signed in. Nobody else can open the door: not
 * an owner, not an admin, not support. Why this way is written down in docs/plans/launch/notes/sign-in.md.
 */
import type express from "express";
import type { Response } from "express";
import {
  LOST_PHONE_DAYS,
  PASSWORD_MIN_LENGTH,
  deviceName,
  passwordProblem,
  type SecurityProof,
  type SecurityStatus,
  type SignedInDevice
} from "@buildflow/shared";
import {
  cookiesAreSecure,
  hashToken,
  newAuthToken,
  parseCookies,
  SESSION_COOKIE,
  SESSION_TTL_MS,
  sessionCookieOptions,
  verifyPassword
} from "../../auth.js";
import { DEMO_ACCOUNT_EMAIL, type Account, type AccountRow, type BuildFlowStore, type Org } from "../../database.js";
import { sendMail } from "../../email.js";
import { createLoginGuard, humanSeconds, type LimitBackend, type RateLimiter } from "../../rateLimit.js";
import type { ScheduleLiveHub } from "../../schedule/live.js";
import { keysAreLocked, keyUri, lockUp, matchBackupCode, matchCode, newBackupCodes, newKey, openUp, readCode } from "./codes.js";
import { describeDevice } from "./devices.js";
import { reportSignInEvent, type SignInEvent, type SignInWay } from "./events.js";
import { noteSignIn } from "./history.js";
import {
  emailChangedMail,
  lostPhoneAskMail,
  lostPhoneStartedMail,
  newBackupCodesMail,
  passwordChangedMail,
  secondStepOffMail,
  secondStepOnMail,
  wrongCodesMail
} from "./mails.js";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

export const TICKET_COOKIE = "bf_second_step";
const TICKET_TTL_MS = 10 * MINUTE;
/** How long a key that was shown waits for its first code. */
const PENDING_TTL_MS = 30 * MINUTE;
/** For a login without password and without second step: signing in again counts as proof for this long. */
const JUST_SIGNED_IN_MS = 15 * MINUTE;
const LOST_LINK_TTL_MS = HOUR;
const LOST_WAIT_MS = LOST_PHONE_DAYS * DAY;
/** After the wait: how long the door stays open. */
const LOST_OPEN_MS = 7 * DAY;

/** What a refused request is answered with. */
export type Refusal = { status: number; error: string; code: string; field?: string; retryAfterSec?: number };
type Outcome<T> = { ok: true; value: T } | { ok: false; refusal: Refusal };

const refuse = (status: number, code: string, error: string, more: Partial<Refusal> = {}): { ok: false; refusal: Refusal } => ({
  ok: false,
  refusal: { status, error, code, ...more }
});
const done = <T>(value: T): Outcome<T> => ({ ok: true, value });

export function answerRefusal(res: Response, { status, ...body }: Refusal): void {
  if (body.retryAfterSec) res.setHeader("Retry-After", String(body.retryAfterSec));
  res.status(status).json(body);
}

/** What signing in answers instead of a session. 401, so that a page that doesn't know the second step treats it as "not signed in". */
export const SECOND_STEP_NEEDED: Refusal = {
  status: 401,
  code: "second_step",
  error: "Type the code from your phone to finish signing in."
};

type SecurityRow = {
  passwordSetAt: string | null;
  secret: string | null;
  onSince: string | null;
  lastStep: number;
  pendingSecret: string | null;
  pendingAt: string | null;
  lostReadyAt: string | null;
  lostEndsAt: string | null;
};
const EMPTY: SecurityRow = {
  passwordSetAt: null,
  secret: null,
  onSince: null,
  lastStep: 0,
  pendingSecret: null,
  pendingAt: null,
  lostReadyAt: null,
  lostEndsAt: null
};
const SECURITY_COLUMNS = Object.keys(EMPTY) as Array<keyof SecurityRow>;
/** The second step and everything that hangs on it, gone. */
const TURNED_OFF: Partial<SecurityRow> = {
  secret: null,
  onSince: null,
  lastStep: 0,
  pendingSecret: null,
  pendingAt: null,
  lostReadyAt: null,
  lostEndsAt: null
};

type SessionRow = {
  token: string;
  deviceId: string;
  browser: string | null;
  system: string | null;
  deviceKind: SignedInDevice["kind"];
  createdAt: string;
  lastUsedAt: string | null;
};
type TicketRow = { tokenHash: string; accountId: string; orgId: string; remember: number; way: SignInWay; expiresAt: string };

export type SignInDeps = {
  mainStore: BuildFlowStore;
  limiter: RateLimiter;
  limitBackend: LimitBackend;
  live: () => ScheduleLiveHub;
  appOriginFor: (req: express.Request) => string;
};

export type SignIn = ReturnType<typeof createSignIn>;

export function createSignIn({ mainStore, limiter, limitBackend, live, appOriginFor }: SignInDeps) {
  const guard = createLoginGuard(limitBackend);
  const nowIso = () => new Date().toISOString();
  const isDemo = (account: Pick<Account, "email">) => account.email === DEMO_ACCOUNT_EMAIL;
  /** Tells whoever listens, and the history of the workspace. A history that can't be written never stops somebody from signing in. */
  const report = (event: Omit<SignInEvent, "at">) => {
    const whole = reportSignInEvent(event);
    try {
      noteSignIn(mainStore, whole);
    } catch (error) {
      console.error("[sign-in] the history failed:", error instanceof Error ? error.message : error);
    }
  };

  /* ── what is kept ─────────────────────────────────────────────────────────── */

  const security = (accountId: string): SecurityRow =>
    mainStore.get<SecurityRow>(`SELECT ${SECURITY_COLUMNS.join(", ")} FROM account_security WHERE accountId = ?`, [accountId]) ?? EMPTY;

  /** Writes these columns of the login's line. Inside a transaction, or followed by flush(). */
  const keep = (accountId: string, patch: Partial<SecurityRow>) => {
    const columns = SECURITY_COLUMNS.filter((column) => column in patch);
    mainStore.run("INSERT OR IGNORE INTO account_security (accountId) VALUES (?)", [accountId]);
    mainStore.run(`UPDATE account_security SET ${columns.map((column) => `${column} = ?`).join(", ")} WHERE accountId = ?`, [
      ...columns.map((column) => patch[column] ?? null),
      accountId
    ]);
  };

  const accountRow = (accountId: string) => mainStore.get<AccountRow>("SELECT * FROM accounts WHERE id = ?", [accountId]);
  /** Google and Microsoft logins are made with a password nobody knows (app.ts), until the person sets one. */
  const hasPassword = (row: Pick<AccountRow, "id" | "authProvider">) => !row.authProvider || security(row.id).passwordSetAt !== null;

  const freshBackupCodes = (accountId: string): string[] => {
    const { codes, hashes } = newBackupCodes();
    mainStore.run("DELETE FROM backup_codes WHERE accountId = ?", [accountId]);
    for (const hash of hashes) mainStore.run("INSERT INTO backup_codes (accountId, codeHash) VALUES (?, ?)", [accountId, hash]);
    return codes;
  };

  const forgetTickets = (accountId: string) => mainStore.run("DELETE FROM second_step_tickets WHERE accountId = ?", [accountId]);

  const turnOff = (accountId: string) =>
    mainStore.transaction(() => {
      keep(accountId, TURNED_OFF);
      mainStore.run("DELETE FROM backup_codes WHERE accountId = ?", [accountId]);
      forgetTickets(accountId);
    });

  /* ── mail ─────────────────────────────────────────────────────────────────── */

  /** In the background: nobody waits for the mail server to be signed in. */
  const mail = (to: string, message: { subject: string; html: string; text: string }) =>
    void sendMail({ to, ...message }).catch((error) =>
      console.error("[sign-in] mail failed:", error instanceof Error ? error.message : error)
    );
  const here = (req: express.Request) => deviceName(describeDevice(req.headers["user-agent"]));

  /* ── sessions, which are the devices ──────────────────────────────────────── */

  const sessionToken = (req: express.Request): string => parseCookies(req.headers.cookie)[SESSION_COOKIE] ?? "";

  const sessionsOf = (accountId: string): SessionRow[] =>
    mainStore.all<SessionRow>(
      `SELECT token, deviceId, browser, system, deviceKind, createdAt, lastUsedAt FROM sessions
       WHERE accountId = ? AND expiresAt > ? ORDER BY COALESCE(lastUsedAt, createdAt) DESC`,
      [accountId, nowIso()]
    );

  /** Signs these out at once: the next request with that cookie is refused, and an open page is told now. */
  const endSessions = (rows: SessionRow[]) => {
    if (rows.length === 0) return;
    mainStore.transaction(() => {
      for (const { token } of rows) mainStore.run("DELETE FROM sessions WHERE token = ?", [token]);
    });
    const gone = new Set(rows.map((row) => row.token));
    live().signOut((token) => gone.has(token));
  };

  const open = (res: Response, account: Account, org: Org, remember: boolean, way: SignInWay) => {
    const req = res.req;
    const device = describeDevice(req.headers["user-agent"]);
    const before = sessionToken(req);
    const token = mainStore.transaction(() => {
      // this browser is about to lose its old cookie, so what that opened would stay on a list with nobody holding it
      // (not the demo's: nobody has a list of those, and the page may still be loading the demo behind the sign-in form)
      if (before)
        mainStore.run("DELETE FROM sessions WHERE token = ? AND accountId NOT IN (SELECT id FROM accounts WHERE email = ?)", [
          before,
          DEMO_ACCOUNT_EMAIL
        ]);
      return mainStore.createSession(account.id, org.id, device).token;
    });
    res.cookie(SESSION_COOKIE, token, sessionCookieOptions(remember ? SESSION_TTL_MS : null));
    if (!isDemo(account)) report({ kind: "signed-in", accountId: account.id, orgId: org.id, way, device: deviceName(device) });
  };

  const touched = new Map<string, number>();
  /** "Last used", kept to the hour: every write rewrites the whole file (as for the Macs, touchDesktopDevice). */
  const touch = (req: express.Request, token: string, account: Account) => {
    const now = Date.now();
    if (isDemo(account) || now - (touched.get(token) ?? 0) < HOUR) return;
    if (touched.size > 5000) touched.clear();
    touched.set(token, now);
    const row = mainStore.get<{ lastUsedAt: string | null }>("SELECT lastUsedAt FROM sessions WHERE token = ?", [token]);
    if (!row || (row.lastUsedAt && now - new Date(row.lastUsedAt).getTime() < HOUR)) return;
    const { browser, system, deviceKind } = describeDevice(req.headers["user-agent"]);
    mainStore.run("UPDATE sessions SET lastUsedAt = ?, browser = ?, system = ?, deviceKind = ? WHERE token = ?", [
      new Date(now).toISOString(),
      browser,
      system,
      deviceKind,
      token
    ]);
    mainStore.flush();
  };

  /* ── the door ─────────────────────────────────────────────────────────────── */

  /**
   * The end of every first step. True: signed in, the cookie is on `res`. False: a second step is on, `res` carries a ticket, and the
   * caller answers SECOND_STEP_NEEDED (or sends the browser to the page that asks for the code).
   */
  const enter = (res: Response, account: Account, org: Org, remember: boolean, way: SignInWay): boolean => {
    const kept = security(account.id);
    if (kept.secret === null || isDemo(account)) {
      open(res, account, org, remember, way);
      return true;
    }
    const now = Date.now();
    if (kept.lostReadyAt && kept.lostEndsAt && now >= Date.parse(kept.lostReadyAt)) {
      if (now < Date.parse(kept.lostEndsAt)) {
        // the three days are over and nobody stopped them
        turnOff(account.id);
        open(res, account, org, remember, way);
        report({ kind: "second-step-off", accountId: account.id, orgId: org.id, because: "lost-phone" });
        mail(
          account.email,
          secondStepOffMail(
            appOriginFor(res.req),
            `The ${LOST_PHONE_DAYS} days without your phone are over and somebody signed in, in ${here(res.req)}.`
          )
        );
        return true;
      }
      keep(account.id, { lostReadyAt: null, lostEndsAt: null });
    }
    const raw = newAuthToken();
    mainStore.transaction(() => {
      mainStore.run("DELETE FROM second_step_tickets WHERE expiresAt < ?", [nowIso()]);
      mainStore.run("INSERT INTO second_step_tickets (tokenHash, accountId, orgId, remember, way, expiresAt) VALUES (?, ?, ?, ?, ?, ?)", [
        hashToken(raw),
        account.id,
        org.id,
        remember ? 1 : 0,
        way,
        new Date(now + TICKET_TTL_MS).toISOString()
      ]);
    });
    res.cookie(TICKET_COOKIE, raw, { ...ticketCookie(), maxAge: TICKET_TTL_MS });
    return false;
  };
  const ticketCookie = () => ({ httpOnly: true, sameSite: "lax" as const, path: "/api/auth", secure: cookiesAreSecure() });

  /** Who is between the two steps in this browser, if the ticket still counts. */
  const waiting = (req: express.Request): { ticket: TicketRow; account: Account; org: Org; kept: SecurityRow } | null => {
    const raw = parseCookies(req.headers.cookie)[TICKET_COOKIE];
    if (!raw) return null;
    const ticket = mainStore.get<TicketRow>("SELECT * FROM second_step_tickets WHERE tokenHash = ?", [hashToken(raw)]);
    if (!ticket || Date.parse(ticket.expiresAt) < Date.now()) return null;
    const account = mainStore.getAccountById(ticket.accountId);
    const org = mainStore.getOrg(ticket.orgId);
    const kept = security(ticket.accountId);
    // turned off in the meantime: the first step has to be done again
    return account && org && kept.secret !== null ? { ticket, account, org, kept } : null;
  };
  const ticketOver = () => refuse(401, "second_step_over", "That took too long. Sign in again.");

  /* ── checking a code, and how often one may try ───────────────────────────── */

  const wait = (retryAfterSec: number, more = "") =>
    refuse(429, "too_many_tries", `Too many tries. Try again in ${humanSeconds(retryAfterSec)}${more}.`, { retryAfterSec });

  /**
   * Counted per login, on top of the limit per address: five wrong in a row lock it for fifteen minutes, as for the password. `hit`
   * counts before the check and in one go, so a hundred tries sent at the same moment are not a hundred tries.
   */
  const mayTry = async (key: string): Promise<Outcome<true>> => {
    const locked = await guard.lockedFor(key);
    if (locked > 0) return wait(locked);
    const burst = await limiter.hit("sign-in-proof", key, 10, 15 * MINUTE);
    return burst.ok ? done(true) : wait(burst.retryAfterSec);
  };

  /** Takes a code off the phone, or a backup code, and uses it up. */
  const takeCode = async (req: express.Request, account: Account, raw: string): Promise<Outcome<true>> => {
    const typed = readCode(raw);
    if (!typed) return refuse(400, "wrong_code", "Type the 6 numbers from your phone, or a spare code.", { field: "code" });
    const key = `second-step:${account.id}`;
    const allowed = await mayTry(key);
    if (!allowed.ok) return allowed;
    if (typed.kind === "phone") {
      // six digits can be guessed by somebody with patience, a backup code can't: 40 tries a day are one chance in eight thousand
      const today = await limiter.hit("second-step-day", account.id, 40, DAY);
      if (!today.ok) return wait(today.retryAfterSec, ", or use a spare code");
    }

    // from here to the write nothing waits, so one code can't be used by two requests
    const kept = security(account.id);
    if (kept.secret === null) return refuse(409, "second_step_is_off", "Two-step sign-in is off.");
    if (typed.kind === "phone") {
      const phoneKey = openUp(kept.secret, account.id);
      if (!phoneKey) {
        console.error("[sign-in] a phone app key can't be opened: BUILDFLOW_SECRET is not the one it was locked with.");
        return refuse(503, "codes_unreadable", "Codes from your phone can't be checked right now. Use a spare code.");
      }
      const match = matchCode(phoneKey, typed.code, kept.lastStep);
      if (match?.used) return refuse(400, "used_code", "That code was used already. Wait for the next one.", { field: "code" });
      if (match) {
        keep(account.id, {
          lastStep: match.step,
          // kept open until now because there was no BUILDFLOW_SECRET: lock it
          ...(kept.secret.startsWith("open:") && keysAreLocked() ? { secret: lockUp(phoneKey, account.id) } : {})
        });
        mainStore.flush();
        await guard.clear(key);
        return done(true);
      }
    } else {
      const unused = mainStore.all<{ codeHash: string }>("SELECT codeHash FROM backup_codes WHERE accountId = ? AND usedAt IS NULL", [
        account.id
      ]);
      const hash = matchBackupCode(
        typed.code,
        unused.map((row) => row.codeHash)
      );
      if (hash) {
        mainStore.run("UPDATE backup_codes SET usedAt = ? WHERE accountId = ? AND codeHash = ?", [nowIso(), account.id, hash]);
        mainStore.flush();
        report({ kind: "backup-code-used", accountId: account.id, orgId: account.orgId });
        await guard.clear(key);
        return done(true);
      }
    }

    await guard.noteFailure(key);
    if ((await guard.lockedFor(key)) > 0 && (await limiter.hit("second-step-mail", account.id, 1, 6 * HOUR)).ok) {
      report({ kind: "second-step-locked", accountId: account.id, orgId: account.orgId });
      mail(account.email, wrongCodesMail(appOriginFor(req), here(req)));
    }
    const words =
      typed.kind === "phone"
        ? "That code isn't right. Check your phone and try again."
        : "That spare code isn't right, or it was used already. Each works once.";
    return refuse(400, "wrong_code", words, { field: "code" });
  };

  /** What this login has to show before something is changed. */
  const proofFor = (req: express.Request, row: AccountRow): SecurityProof => {
    if (hasPassword(row)) return "password";
    if (security(row.id).secret !== null) return "code";
    const session = mainStore.get<{ createdAt: string }>("SELECT createdAt FROM sessions WHERE token = ?", [sessionToken(req)]);
    return session && Date.now() - Date.parse(session.createdAt) < JUST_SIGNED_IN_MS ? "just-signed-in" : "sign-in-again";
  };

  /** Every change on the Security page starts here: never the shared demo login, and never without proof. */
  const prove = async (req: express.Request, account: Account, proof: string): Promise<Outcome<AccountRow>> => {
    if (isDemo(account)) return refuse(403, "demo", "This is the shared demo login, so nothing here can be changed.");
    const row = accountRow(account.id);
    if (!row) return refuse(404, "no_account", "Account not found.");
    const kind = proofFor(req, row);
    if (kind === "just-signed-in") return done(row);
    if (kind === "sign-in-again") return refuse(403, "sign_in_again", "Sign in again first, so we know it's you.");
    if (kind === "code") {
      const taken = await takeCode(req, account, proof);
      return taken.ok ? done(row) : { ok: false, refusal: { ...taken.refusal, field: "proof" } };
    }
    if (!proof) return refuse(400, "wrong_password", "Type your password.", { field: "proof" });
    const key = `prove:${account.id}`;
    const allowed = await mayTry(key);
    if (!allowed.ok) return allowed;
    if (!verifyPassword(proof, row.passwordHash)) {
      await guard.noteFailure(key);
      return refuse(400, "wrong_password", "That isn't your password.", { field: "proof" });
    }
    await guard.clear(key);
    return done(row);
  };

  /* ── the password ─────────────────────────────────────────────────────────── */

  /** After a reset by mail: everybody out, Macs included, as it always was; and what was half done is gone. */
  const passwordWasReset = (account: Account, password: string) => {
    const sessions = sessionsOf(account.id);
    mainStore.transaction(() => {
      mainStore.setAccountPassword(account.id, password);
      keep(account.id, { passwordSetAt: nowIso() });
      forgetTickets(account.id);
    });
    const gone = new Set(sessions.map((row) => row.token));
    live().signOut((token) => gone.has(token));
    report({ kind: "password-changed", accountId: account.id, orgId: account.orgId, way: "reset" });
  };

  const changePassword = async (req: express.Request, account: Account, proof: string, next: string): Promise<Outcome<true>> => {
    // the new one first, so that a code isn't used up for a password that is refused
    const problem =
      next.length < PASSWORD_MIN_LENGTH || next.length > 200
        ? `Password must be ${PASSWORD_MIN_LENGTH} to 200 characters.`
        : passwordProblem(next, account.email);
    if (problem && !isDemo(account)) return refuse(400, "weak_password", problem, { field: "password" });
    const proved = await prove(req, account, proof);
    if (!proved.ok) return proved;
    const row = proved.value;
    if (hasPassword(row) && verifyPassword(next, row.passwordHash))
      return refuse(400, "same_password", "That is the password you have now.", { field: "password" });

    const current = sessionToken(req);
    const others = sessionsOf(account.id).filter((session) => session.token !== current);
    mainStore.transaction(() => {
      mainStore.setAccountPassword(account.id, next, current);
      keep(account.id, { passwordSetAt: nowIso(), lostReadyAt: null, lostEndsAt: null });
      forgetTickets(account.id);
      mainStore.run("DELETE FROM auth_tokens WHERE accountId = ? AND kind != 'verify'", [account.id]);
    });
    const gone = new Set(others.map((session) => session.token));
    live().signOut((token) => gone.has(token));
    report({ kind: "password-changed", accountId: account.id, orgId: account.orgId, device: here(req), count: others.length });
    mail(account.email, passwordChangedMail(appOriginFor(req), here(req)));
    return done(true);
  };

  /**
   * Another email address for the login (PATCH /api/auth/account). It asks for the same proof as a new password: otherwise somebody at
   * an unlocked computer puts in an address of their own, and "Forgot password?" and the lost-phone link do the rest. The address it
   * had is told, and links on their way to it stop working.
   */
  const emailWasChanged = (req: express.Request, before: Account) => {
    mainStore.transaction(() => {
      keep(before.id, { lostReadyAt: null, lostEndsAt: null });
      mainStore.run("DELETE FROM auth_tokens WHERE accountId = ? AND kind != 'verify'", [before.id]);
    });
    report({ kind: "email-changed", accountId: before.id, orgId: before.orgId, device: here(req) });
    mail(before.email, emailChangedMail(appOriginFor(req), here(req)));
  };

  /* ── what the page shows ──────────────────────────────────────────────────── */

  const status = (req: express.Request, account: Account): SecurityStatus => {
    const demo = isDemo(account);
    const row = accountRow(account.id);
    const kept = security(account.id);
    const current = sessionToken(req);
    const on = kept.secret !== null;
    const waitOver = kept.lostEndsAt !== null && Date.parse(kept.lostEndsAt) < Date.now();
    const provider = row?.authProvider;
    return {
      demo,
      email: account.email,
      proof: row && !demo ? proofFor(req, row) : "password",
      provider: provider === "google" || provider === "microsoft" ? provider : null,
      password: { has: row ? hasPassword(row) : true, changedAt: kept.passwordSetAt },
      twoStep: {
        on,
        since: kept.onSince,
        backupCodesLeft:
          mainStore.get<{ n: number }>("SELECT COUNT(*) AS n FROM backup_codes WHERE accountId = ? AND usedAt IS NULL", [account.id])?.n ??
          0,
        keyLocked: kept.secret !== null ? !kept.secret.startsWith("open:") : keysAreLocked(),
        lostPhoneReadyAt: on && !waitOver ? kept.lostReadyAt : null
      },
      // the demo is many people in one login: whose browsers those are is nobody's business
      devices: demo
        ? []
        : sessionsOf(account.id)
            .map((session) => ({
              id: session.deviceId,
              thisOne: session.token === current,
              browser: session.browser,
              system: session.system,
              kind: session.deviceKind,
              signedInAt: session.createdAt,
              lastUsedAt: session.lastUsedAt
            }))
            .sort((a, b) => Number(b.thisOne) - Number(a.thisOne)),
      macs: demo ? 0 : mainStore.desktopDevicesForAccount(account.id).length
    };
  };

  return {
    isDemo,
    enter,
    touch,
    status,
    waiting,
    ticketOver,
    prove,
    changePassword,
    passwordWasReset,
    emailWasChanged,

    /** The second step. Opens the session the first one asked for. */
    async finishSecondStep(req: express.Request, res: Response, code: string): Promise<Outcome<{ account: Account; org: Org }>> {
      const found = waiting(req);
      if (!found) return ticketOver();
      const taken = await takeCode(req, found.account, code);
      if (!taken.ok) return taken;
      // read again: the password may have been changed while the code was checked, which ends every ticket
      const still = waiting(req);
      if (!still) return ticketOver();
      const { ticket, account, org } = still;
      mainStore.run("DELETE FROM second_step_tickets WHERE tokenHash = ?", [ticket.tokenHash]);
      const wasWaiting = still.kept.lostReadyAt !== null;
      if (wasWaiting) keep(account.id, { lostReadyAt: null, lostEndsAt: null }); // they have their phone, or a code
      open(res, account, org, ticket.remember === 1, ticket.way);
      res.clearCookie(TICKET_COOKIE, ticketCookie());
      if (wasWaiting) report({ kind: "lost-phone-stopped", accountId: account.id, orgId: org.id });
      return done({ account, org });
    },

    /** "I don't have my phone or a backup code": the link goes to their own mail, and nothing starts before it is used. */
    async askLostPhone(req: express.Request): Promise<Outcome<{ readyAt: string | null; token?: string }>> {
      const found = waiting(req);
      if (!found) return ticketOver();
      const { account, kept } = found;
      if (kept.lostReadyAt) return done({ readyAt: kept.lostReadyAt });
      const allowed = await limiter.hit("lost-phone", account.id, 3, HOUR);
      if (!allowed.ok) return wait(allowed.retryAfterSec);
      const token = mainStore.createAuthToken(account.id, "lost-phone", LOST_LINK_TTL_MS);
      const link = `${appOriginFor(req)}/#lost-phone?do=start&token=${encodeURIComponent(token)}`;
      mail(account.email, lostPhoneAskMail(link, here(req)));
      return done({ readyAt: null, token });
    },

    /** The button behind the link in that mail. */
    startLostPhone(req: express.Request, raw: string): Outcome<{ readyAt: string; stopToken?: string }> {
      const account = mainStore.consumeAuthToken(raw, "lost-phone");
      const kept = account ? security(account.id) : EMPTY;
      if (!account || kept.secret === null)
        return refuse(400, "token_invalid", "This link is too old or was used already. Sign in and ask for a new one.");
      if (kept.lostReadyAt) return done({ readyAt: kept.lostReadyAt });
      const readyAt = new Date(Date.now() + LOST_WAIT_MS).toISOString();
      keep(account.id, { lostReadyAt: readyAt, lostEndsAt: new Date(Date.now() + LOST_WAIT_MS + LOST_OPEN_MS).toISOString() });
      const stopToken = mainStore.createAuthToken(account.id, "lost-phone-stop", LOST_WAIT_MS + LOST_OPEN_MS); // saves the line above too
      const link = `${appOriginFor(req)}/#lost-phone?do=stop&token=${encodeURIComponent(stopToken)}`;
      mail(account.email, lostPhoneStartedMail(link));
      report({ kind: "lost-phone-started", accountId: account.id, orgId: account.orgId, device: here(req) });
      return done({ readyAt, stopToken });
    },

    /** From the mail (a token), or on the Security page (signed in). Stopping needs no proof: it only makes things stricter. */
    stopLostPhone(by: { token: string } | { account: Account }): Outcome<true> {
      const account = "account" in by ? by.account : mainStore.consumeAuthToken(by.token, "lost-phone-stop");
      if (!account) return refuse(400, "token_invalid", "This link is too old or was used already.");
      if (security(account.id).lostReadyAt) {
        keep(account.id, { lostReadyAt: null, lostEndsAt: null });
        mainStore.flush();
        report({ kind: "lost-phone-stopped", accountId: account.id, orgId: account.orgId });
      }
      return done(true);
    },

    /** A new key, shown once. Nothing changes until confirmTwoStep has seen a code made with it. */
    async startTwoStep(req: express.Request, account: Account, proof: string): Promise<Outcome<{ key: string; uri: string }>> {
      const proved = await prove(req, account, proof);
      if (!proved.ok) return proved;
      if (security(account.id).secret !== null) return refuse(409, "second_step_is_on", "Two-step sign-in is on already.");
      const key = newKey();
      keep(account.id, { pendingSecret: lockUp(key, account.id), pendingAt: nowIso() });
      mainStore.flush();
      return done({ key, uri: keyUri(key, account.email) });
    },

    async confirmTwoStep(req: express.Request, account: Account, raw: string): Promise<Outcome<{ backupCodes: string[] }>> {
      if (isDemo(account)) return refuse(403, "demo", "This is the shared demo login, so nothing here can be changed.");
      const allowed = await mayTry(`set-up:${account.id}`);
      if (!allowed.ok) return allowed;
      const kept = security(account.id);
      if (kept.secret !== null) return refuse(409, "second_step_is_on", "Two-step sign-in is on already.");
      const fresh = kept.pendingSecret && kept.pendingAt && Date.now() - Date.parse(kept.pendingAt) < PENDING_TTL_MS;
      const key = fresh ? openUp(kept.pendingSecret!, account.id) : null;
      if (!key) return refuse(409, "start_again", "That took too long. Start again.");
      const typed = readCode(raw);
      const match = typed?.kind === "phone" ? matchCode(key, typed.code, 0) : null;
      if (!match) return refuse(400, "wrong_code", "That code isn't right. Check your phone and try again.", { field: "code" });
      const backupCodes = mainStore.transaction(() => {
        keep(account.id, {
          ...TURNED_OFF, // nothing left over from an earlier time
          secret: lockUp(key, account.id),
          onSince: nowIso(),
          lastStep: match.step
        });
        return freshBackupCodes(account.id);
      });
      report({ kind: "second-step-on", accountId: account.id, orgId: account.orgId, device: here(req) });
      mail(account.email, secondStepOnMail(appOriginFor(req), here(req)));
      return done({ backupCodes });
    },

    async stopTwoStep(req: express.Request, account: Account, proof: string): Promise<Outcome<true>> {
      const proved = await prove(req, account, proof);
      if (!proved.ok) return proved;
      if (security(account.id).secret === null) return done(true);
      turnOff(account.id);
      report({ kind: "second-step-off", accountId: account.id, orgId: account.orgId, because: "asked", device: here(req) });
      mail(account.email, secondStepOffMail(appOriginFor(req), `It was turned off in ${here(req)}.`));
      return done(true);
    },

    async remakeBackupCodes(req: express.Request, account: Account, proof: string): Promise<Outcome<{ backupCodes: string[] }>> {
      const proved = await prove(req, account, proof);
      if (!proved.ok) return proved;
      if (security(account.id).secret === null) return refuse(409, "second_step_is_off", "Turn two-step sign-in on first.");
      const backupCodes = mainStore.transaction(() => freshBackupCodes(account.id));
      report({ kind: "backup-codes-made", accountId: account.id, orgId: account.orgId, device: here(req) });
      mail(account.email, newBackupCodesMail(appOriginFor(req), here(req)));
      return done({ backupCodes });
    },

    /** One of your own devices, or with `null` all the others. Never the one asking: that is "Log out". */
    signOutDevices(req: express.Request, account: Account, id: string | null): Outcome<number> {
      if (isDemo(account)) return refuse(403, "demo", "This is the shared demo login, so nothing here can be changed.");
      const current = sessionToken(req);
      const mine = sessionsOf(account.id);
      if (id !== null && mine.some((session) => session.deviceId === id && session.token === current))
        return refuse(400, "this_device", "This is the device you are using. Log out instead.");
      const rows = mine.filter((session) => session.token !== current && (id === null || session.deviceId === id));
      // somebody else's device and no device at all get the same answer
      if (id !== null && rows.length === 0) return refuse(404, "device_not_found", "That device is signed out already.");
      if (rows.length === 0) return done(0);
      endSessions(rows);
      report({
        kind: "device-signed-out",
        accountId: account.id,
        orgId: account.orgId,
        count: rows.length,
        ...(id !== null ? { device: deviceName(rows[0]) } : {})
      });
      return done(rows.length);
    }
  };
}
