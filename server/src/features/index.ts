/**
 * The routes of the features added from 2026-12-31 on, each in a file of its own (features/<feature>/routes.ts) and called from
 * registerFeatures. app.ts hands them what they need, so that app.ts itself hardly has to change.
 *
 * Two things a new route needs, both outside this folder:
 * 1. A line in ROUTE_POLICY (permissions.ts): a capability, "signed-in" or "public". Without it the server doesn't start.
 * 2. If it reads or writes a workspace: a path under one of OPS_PREFIXES (app.ts). Only those paths check the login and point `store`
 *    at the caller's own workspace. Anywhere else `store` is silently the SHARED main database. A public page that shows something of
 *    a workspace (a link sent to a customer or a crew) has to find that workspace itself: withWorkspace(orgId, …).
 */
import type express from "express";
import type { ScheduleLiveEvent } from "@buildflow/shared";
import type { Account, BuildFlowStore, Org } from "../database.js";
import type { OpsRecipients } from "../notify.js";
import type { RateLimiter } from "../rateLimit.js";
import type { ScheduleLiveHub } from "../schedule/live.js";
import type { StoreManager } from "../stores.js";
import { registerHistoryRoutes } from "./history/routes.js";
import { registerSignInRoutes } from "./sign-in/routes.js";
import type { SignIn } from "./sign-in/service.js";
import { registerPlanRoutes } from "./plans/routes.js";
import type { Plans } from "./plans/standing.js";

export type FeatureContext = {
  /** The caller's workspace, on paths under OPS_PREFIXES. Everywhere else it is the main database: see above. */
  store: BuildFlowStore;
  /** Logins, sessions, invites, workspaces, the waitlist and payments. */
  mainStore: BuildFlowStore;
  stores: StoreManager;
  limiter: RateLimiter;
  /** Runs `work` with `store` pointing at that workspace, for routes without a login. The workspace stays open until it is done. */
  withWorkspace: <T>(orgId: string, work: () => T | Promise<T>) => Promise<T>;
  /** The address of the website, for links in emails and texts. The caller can't choose it. */
  appOriginFor: (req: express.Request) => string;
  /** Where somebody comes back to after another site's page (paying). Like appOriginFor; the page may also name its address in the body. */
  redirectBase: (req: express.Request, supplied?: string) => string;
  /** At most `max` calls in `windowMs` for one login, or one address without a login. For routes that cost somebody outside something. */
  costLimit: (bucket: string, max: number, windowMs: number) => express.RequestHandler;
  /** Who hears about operations in a workspace. */
  opsRecipients: (orgId: string) => OpsRecipients;
  /** The live feed of every workspace, for a route without a login: live.publish(orgId, …). */
  live: ScheduleLiveHub;
  /** Tells every open page of this workspace that something changed, so it reads it again. */
  announce: (req: express.Request, event: Pick<ScheduleLiveEvent, "kind" | "op" | "ids">) => void;
  /** The second step, the devices and the password (sign-in/service.ts). */
  signIn: SignIn;
  /** What signing in answers. */
  sessionPayload: (account: Account, org: Org) => object;
  /** Tests read mailed tokens from the answer. Never on in production. */
  exposeTokens: boolean;
  /** Where a workspace stands: free days, plan, how many people fit. */
  plans: Plans;
};

export function registerFeatures(app: express.Express, context: FeatureContext): void {
  // one line for each feature
  registerHistoryRoutes(app, context);
  registerSignInRoutes(app, context);
  registerPlanRoutes(app, context);
}
