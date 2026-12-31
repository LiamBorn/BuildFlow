/**
 * The routes of safer sign-in. Under /api/auth: no session yet, so each asks for the ticket or a mailed token itself (service.ts).
 * Under /api/me/security: signed in, your own login only; there is no way to name somebody else's.
 */
import type express from "express";
import { z } from "zod";
import type { Account } from "../../database.js";
import type { FeatureContext } from "../index.js";
import { answerRefusal } from "./service.js";

const QUARTER = 15 * 60 * 1000;
/** As wide as anything somebody can sensibly type. What it means is decided in service.ts. */
const text = z.string().max(200).default("");
const field = (req: express.Request, name: string): string => {
  const parsed = z.object({ [name]: text }).safeParse(req.body ?? {});
  return parsed.success ? (parsed.data[name] ?? "") : "";
};

export function registerSignInRoutes(app: express.Express, { signIn, limiter, sessionPayload, exposeTokens }: FeatureContext): void {
  // keys, codes and the list of devices stay out of every cache
  const quiet: express.RequestHandler = (_req, res, next) => {
    res.setHeader("Cache-Control", "no-store");
    next();
  };
  const me = (req: express.Request): Account => req.account!;

  /* ── between the first step and the second ────────────────────────────────── */

  app.get("/api/auth/second-step", quiet, (req, res) => {
    const found = signIn.waiting(req);
    if (!found) return answerRefusal(res, signIn.ticketOver().refusal);
    res.json({ lostPhoneReadyAt: found.kept.lostReadyAt });
  });

  app.post("/api/auth/second-step", quiet, limiter.byIp("second-step", 30, QUARTER), async (req, res) => {
    const outcome = await signIn.finishSecondStep(req, res, field(req, "code"));
    if (!outcome.ok) return answerRefusal(res, outcome.refusal);
    res.json(sessionPayload(outcome.value.account, outcome.value.org));
  });

  app.post("/api/auth/second-step/lost", quiet, limiter.byIp("lost-phone", 10, QUARTER), async (req, res) => {
    const outcome = await signIn.askLostPhone(req);
    if (!outcome.ok) return answerRefusal(res, outcome.refusal);
    const { readyAt, token } = outcome.value;
    res.json({ lostPhoneReadyAt: readyAt, ...(exposeTokens && token ? { debugToken: token } : {}) });
  });

  app.post("/api/auth/lost-phone/start", quiet, limiter.byIp("lost-phone-link", 20, QUARTER), (req, res) => {
    const outcome = signIn.startLostPhone(req, field(req, "token"));
    if (!outcome.ok) return answerRefusal(res, outcome.refusal);
    const { readyAt, stopToken } = outcome.value;
    res.json({ lostPhoneReadyAt: readyAt, ...(exposeTokens && stopToken ? { debugToken: stopToken } : {}) });
  });

  app.post("/api/auth/lost-phone/stop", quiet, limiter.byIp("lost-phone-link", 20, QUARTER), (req, res) => {
    const outcome = signIn.stopLostPhone({ token: field(req, "token") });
    if (!outcome.ok) return answerRefusal(res, outcome.refusal);
    res.json({ ok: true });
  });

  /* ── Settings › Security ──────────────────────────────────────────────────── */

  app.get("/api/me/security", quiet, (req, res) => {
    res.json(signIn.status(req, me(req)));
  });

  const change = limiter.byIp("security", 40, QUARTER);

  app.post("/api/me/security/two-step/start", quiet, change, async (req, res) => {
    const outcome = await signIn.startTwoStep(req, me(req), field(req, "proof"));
    if (!outcome.ok) return answerRefusal(res, outcome.refusal);
    res.json(outcome.value);
  });

  app.post("/api/me/security/two-step/confirm", quiet, change, async (req, res) => {
    const outcome = await signIn.confirmTwoStep(req, me(req), field(req, "code"));
    if (!outcome.ok) return answerRefusal(res, outcome.refusal);
    res.json({ ...outcome.value, status: signIn.status(req, me(req)) });
  });

  app.post("/api/me/security/two-step/off", quiet, change, async (req, res) => {
    const outcome = await signIn.stopTwoStep(req, me(req), field(req, "proof"));
    if (!outcome.ok) return answerRefusal(res, outcome.refusal);
    res.json({ status: signIn.status(req, me(req)) });
  });

  app.post("/api/me/security/backup-codes", quiet, change, async (req, res) => {
    const outcome = await signIn.remakeBackupCodes(req, me(req), field(req, "proof"));
    if (!outcome.ok) return answerRefusal(res, outcome.refusal);
    res.json({ ...outcome.value, status: signIn.status(req, me(req)) });
  });

  app.post("/api/me/security/password", quiet, change, async (req, res) => {
    const outcome = await signIn.changePassword(req, me(req), field(req, "proof"), field(req, "password"));
    if (!outcome.ok) return answerRefusal(res, outcome.refusal);
    res.json({ status: signIn.status(req, me(req)) });
  });

  app.post("/api/me/security/lost-phone/stop", quiet, change, (req, res) => {
    if (signIn.isDemo(me(req)))
      return answerRefusal(res, { status: 403, code: "demo", error: "This is the shared demo login, so nothing here can be changed." });
    signIn.stopLostPhone({ account: me(req) });
    res.json({ status: signIn.status(req, me(req)) });
  });

  app.delete("/api/me/security/devices", quiet, change, (req, res) => {
    const outcome = signIn.signOutDevices(req, me(req), null);
    if (!outcome.ok) return answerRefusal(res, outcome.refusal);
    res.json({ signedOut: outcome.value, status: signIn.status(req, me(req)) });
  });

  app.delete("/api/me/security/devices/:id", quiet, change, (req, res) => {
    const outcome = signIn.signOutDevices(req, me(req), String(req.params.id));
    if (!outcome.ok) return answerRefusal(res, outcome.refusal);
    res.json({ signedOut: outcome.value, status: signIn.status(req, me(req)) });
  });
}
