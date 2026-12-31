/**
 * How somebody arrives at #create-account when they have a login: the page then opens on signing in, not on signing up, and on the
 * part of it they need.
 *
 *   /?oauth=second-step#create-account   Google or Microsoft said yes, and the second step is waiting
 *   /?signed-out=1#create-account        signed out from another device (signedOut.ts)
 *   /#create-account?forgot              the button in the mails about somebody's sign-in: a new password
 */
export type Arrival = "second-step" | "signed-out" | "forgot";

export function arrival(): Arrival | null {
  if (typeof window === "undefined") return null;
  const params = new URLSearchParams(window.location.search);
  if (params.get("oauth") === "second-step") return "second-step";
  if (params.get("signed-out")) return "signed-out";
  return window.location.hash === "#create-account?forgot" ? "forgot" : null;
}

/** Read once: a reload is an ordinary visit. */
export function forgetArrival(): void {
  if (arrival()) window.history.replaceState(null, "", `${window.location.pathname}#create-account`);
}
