/**
 * WHERE LEAVING GOES. "Not for you? Download all your data, or delete the workspace." stands here once both can be done, at the foot of
 * the window of day 15 and of Settings › Billing. Until then it shows nothing, because a link to something that isn't there is a promise.
 *
 * For whoever builds the two: return the line from here and it stands in both places. The routes ask for `export.data` and `org.danger`,
 * which go on without a plan (server/src/features/plans/lock.ts), so neither needs anything more to work on day 15. Deleting a workspace
 * has to end what it still pays for first: `plans.purchases(orgId)` lists it.
 */
export function Leaving() {
  return null;
}
