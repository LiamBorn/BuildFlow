/**
 * What a workspace may do without a plan, decided in one place.
 *
 * The guard in permissions.ts asks here after it has checked the rights, for every route there is. Nothing is listed route by route: the
 * answer follows from the capability the route asks for. What isn't on the list below is refused, so a route or a capability that somebody
 * adds later, without thinking of this, is refused in a locked workspace until they decide otherwise. test/plan-lock.test.ts walks all of
 * them.
 */
import { ADD_ONS, ADD_ON_NEEDED, PLAN_NEEDED, type OnboardingProductId, type PlanStanding } from "@buildflow/shared";
import type { Capability, PlanCheck, Policy } from "../../permissions.js";
import type { Plans } from "./standing.js";

/** These go on when the free days are over and no plan was picked. */
export const GOES_ON_WITHOUT_PLAN: ReadonlySet<Capability> = new Set<Capability>([
  // reading and taking along
  "schedule.read",
  "history.read",
  "reports.read",
  "timecard.read",
  "feeds.read",
  "team.read",
  "export.data",
  // paying, and going to Free
  "billing.plan",
  "billing.pay",
  // leaving, handing over and deleting the workspace
  "org.leave",
  "org.transfer",
  "org.danger",
  // fewer people: the way back to Free for somebody with more than it holds
  "team.remove",
  "team.invite.revoke",
  // one's own calendar on one's own login
  "meetings.connect"
]);

/**
 * Routes every signed-in person may use don't name a capability, so they can't be told apart by one. Everything about the person themself
 * goes on by its address, and these few by name. The rest is refused.
 */
const OWN_THINGS = /^\/api\/(me|auth)\//;
const SIGNED_IN_GOES_ON: ReadonlySet<string> = new Set([
  "POST /api/feedback",
  // another workspace, with free days or a plan of its own
  "POST /api/workspaces",
  "POST /api/workspaces/:id/switch",
  // the Mac app: disconnecting it, what was seen there, saying no to something that was never done
  "POST /api/desktop/disconnect",
  "POST /api/desktop/inbox/state",
  "POST /api/desktop/proposals/:id/reject"
]);

/** What needs an add-on to be changed. Reading it goes on, so that nobody loses sight of hours they logged. */
const NEEDS_ADD_ON: Partial<Record<Capability, OnboardingProductId>> = {
  "timecard.log": "time-cards",
  "timecard.approve": "time-cards"
};

export type PlanRefusal = {
  status: 402;
  body: { error: string; code: typeof PLAN_NEEDED | typeof ADD_ON_NEEDED; addOn?: OnboardingProductId };
};

/** Whether this can need a plan at all. False for most requests, and then nobody has to look anything up. */
export function mayNeedPlan(policy: Policy | undefined, method: string, key: string): boolean {
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") return false;
  // Open to people without a login: signing in and out, the waitlist, the payment service's news.
  if (policy === "public") return false;
  if (policy === "signed-in") return !(SIGNED_IN_GOES_ON.has(key) || OWN_THINGS.test(key.slice(key.indexOf(" ") + 1)));
  const need = typeof policy === "object" ? policy.signedIn : policy;
  return need === undefined || !GOES_ON_WITHOUT_PLAN.has(need);
}

/** The refusal for something that needs `need` in a workspace that stands like this, or null. */
export function refusalFor(standing: PlanStanding, need: Capability | null, isOwner: boolean): PlanRefusal | null {
  if (standing.locked) {
    return {
      status: 402,
      body: {
        code: PLAN_NEEDED,
        error: isOwner
          ? "Your free days are over. Everything is still here to read; pick a plan to change it again."
          : "The free days of this workspace are over. Everything is still here to read. Ask the Owner to pick a plan."
      }
    };
  }
  const addOn = need ? NEEDS_ADD_ON[need] : undefined;
  if (addOn && !standing.addOns.includes(addOn)) {
    return {
      status: 402,
      body: {
        code: ADD_ON_NEEDED,
        addOn,
        error: isOwner
          ? `${ADD_ONS[addOn].name} isn't part of your plan. What was logged is still here to read; add it in Settings, Billing to go on.`
          : `${ADD_ONS[addOn].name} isn't part of this workspace's plan. What was logged is still here to read. Ask the Owner to add it.`
      }
    };
  }
  return null;
}

/** The question the guard asks for every request. Null at once while payments aren't ready, and for everything that never needs a plan. */
export const planCheck =
  (plans: Plans): PlanCheck =>
  (req, policy, key) => {
    if (!req.org || !mayNeedPlan(policy, req.method, key) || !plans.paymentsOnSince()) return null;
    const named = typeof policy === "object" ? policy.signedIn : policy;
    const need = named === undefined || named === "signed-in" || named === "public" ? null : named;
    return plans.of(req.org.id).then((standing) => refusalFor(standing, need, req.account?.role === "owner"));
  };
