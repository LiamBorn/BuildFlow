/** A workspace, its people, a pretend payment service, and a way to let days pass: what the plan tests stand on. */
import { once } from "node:events";
import fs from "node:fs";
import type { Server } from "node:http";
import os from "node:os";
import path from "node:path";
import request from "supertest";
import type { PermissionLevel, PlanStanding } from "@buildflow/shared";
import { createApp } from "../../src/app.js";
import type { BuildFlowStore } from "../../src/database.js";
import type { StoreManager } from "../../src/stores.js";
import { PretendPayments, pretendSettings } from "./pretendPayments.js";

export type App = Awaited<ReturnType<typeof createApp>>;
export type Agent = ReturnType<typeof request.agent>;

export const mainOf = (app: App): BuildFlowStore => (app.locals.storeManager as StoreManager).main;

/**
 * Every app of these tests listens at one address of its own. Without that, each call would open a new port, and with hundreds of calls one
 * of them sooner or later is a port on which another program of this computer already answers.
 */
const doors = new WeakMap<App, Server>();
const doorOf = (app: App) => doors.get(app) ?? app;

export const newApp = async (dataFile = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "buildflow-plans-")), "test.sqlite")) => {
  process.env.TRUST_PROXY = "1"; // so that each visitor below has an address of their own
  const app = await createApp({ dataFile, reset: false });
  const door = app.listen(0, "127.0.0.1");
  await once(door, "listening");
  door.unref();
  doors.set(app, door);
  return app;
};

let visitors = 0;
/** Somebody with a browser and an address of their own: signing up and joining are limited per address, and these tests do both a lot. */
export function visitor(app: App): Agent {
  visitors += 1;
  const agent = request.agent(doorOf(app));
  agent.set("X-Forwarded-For", `10.0.${Math.floor(visitors / 250)}.${(visitors % 250) + 1}`);
  return agent;
}

/** Payments switched on, with a pretend service that calls `app` back. The settings go away with `restore`. */
export async function withPayments() {
  const before = { ...process.env };
  const service = new PretendPayments();
  const { stop } = await service.start();
  Object.assign(process.env, pretendSettings(service.address));
  return {
    service,
    /** Lets the service call this app, the way the real one would. */
    connect: (app: App) => service.hearsAt((body, signature) => callHook(app, body, signature)),
    restore: async () => {
      process.env = before;
      await stop();
    }
  };
}

export const callHook = async (app: App, body: string, signature: string) =>
  (
    await request(doorOf(app))
      .post("/api/billing/webhook")
      .set("Content-Type", "application/json")
      .set("Stripe-Signature", signature)
      .send(body)
  ).status;

let made = 0;
/** A workspace with its Owner signed in and set up. `plan`: what the Owner picked while setting up. */
export async function newWorkspace(app: App, options: { plan?: string; setUp?: boolean } = {}) {
  made += 1;
  const owner = visitor(app);
  const email = `owner${made}@example.com`;
  const signup = await owner
    .post("/api/auth/signup")
    .send({ name: "Dana Brooks", email, password: "Roller-Tack-2026", orgName: `Asphalt ${made}`, acceptTerms: true })
    .expect(201);
  const orgId: string = signup.body.org.id;
  if (options.setUp !== false) {
    await owner
      .post("/api/business-profile")
      .send({ businessType: "Asphalt", ...(options.plan ? { selectedPlan: options.plan } : {}) })
      .expect(200);
  }
  const main = mainOf(app);
  /** An invite in hand, as if its email had arrived. */
  const invite = (address: string, permission: PermissionLevel = "member") =>
    main.createInvite({
      orgId,
      email: address,
      permission,
      invitedBy: main.accountsForOrg(orgId)[0].id,
      ttlMs: 7 * 86_400_000,
      sent: true
    }).token;
  let joined = 0;
  const join = async (permission: PermissionLevel = "member"): Promise<Agent> => {
    joined += 1;
    const agent = visitor(app);
    const token = invite(`crew${made}-${joined}@example.com`, permission);
    await agent
      .post("/api/auth/invite/accept")
      .send({ token, name: `Crew ${joined}`, password: "Roller-Tack-2026", acceptTerms: true })
      .expect(201);
    return agent;
  };
  const standing = async (as: Agent = owner): Promise<PlanStanding> => (await as.get("/api/bootstrap").expect(200)).body.standing;
  return { owner, orgId, email, invite, join, standing };
}

/** Lets days pass, by moving everything a workspace's free days are counted from into the past. */
export async function daysPass(app: App, orgId: string, days: number) {
  const earlier = (iso: string) => new Date(Date.parse(iso) - days * 86_400_000).toISOString();
  const main = mainOf(app);
  main.run("UPDATE orgs SET createdAt = ? WHERE id = ?", [earlier(main.getOrg(orgId)!.createdAt), orgId]);
  const fact = main.get<{ value: string }>("SELECT value FROM plan_facts WHERE key = 'payments'");
  if (fact) {
    const payments = JSON.parse(fact.value) as { mode: string; since: string };
    main.run("UPDATE plan_facts SET value = ? WHERE key = 'payments'", [JSON.stringify({ ...payments, since: earlier(payments.since) })]);
  }
  main.flush();
  const own = await (app.locals.storeManager as StoreManager).getOrgStore(orgId);
  const setUp = own.onboardingCompletedAt();
  if (setUp) own.setWorkspaceSetting("onboardingCompletedAt", earlier(setUp));
  own.flush();
}
