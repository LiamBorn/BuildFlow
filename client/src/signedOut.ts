/**
 * Signed out from somewhere else: on the Security page of another device, or because the password was changed there.
 *
 * The server refuses the next request with that cookie, and an open schedule hears it at once (schedule/live.ts). A window on another
 * page asks for nothing by itself, so askNowAndThen asks for it. All three say so here, and App.tsx, which asks the server once more,
 * goes to the sign-in page. Before 2026-12-31 the program quietly opened the shared demo instead.
 */
const EVENT = "buildflow:signed-out";

export const noteSignedOut = () => void window.dispatchEvent(new Event(EVENT));

export function onSignedOut(listener: () => void): () => void {
  window.addEventListener(EVENT, listener);
  return () => window.removeEventListener(EVENT, listener);
}

export const ASK_EVERY_MS = 30_000;
/** Have it asked again when somebody comes back to the window, and every half minute while it can be seen. */
export function askNowAndThen(): () => void {
  let last = Date.now();
  const ask = () => {
    if (document.visibilityState === "hidden" || Date.now() - last < 2000) return;
    last = Date.now();
    noteSignedOut();
  };
  const timer = window.setInterval(ask, ASK_EVERY_MS);
  window.addEventListener("focus", ask);
  document.addEventListener("visibilitychange", ask);
  return () => {
    window.clearInterval(timer);
    window.removeEventListener("focus", ask);
    document.removeEventListener("visibilitychange", ask);
  };
}

export const SIGNED_OUT_URL = "/?signed-out=1#create-account";
/** A fresh page, so nothing of the workspace stays on the screen or in memory. */
export const signedOutPage = { open: () => window.location.assign(SIGNED_OUT_URL) };

/**
 * That somebody with a login of their own was here, and nothing else about them. A visitor without a session gets the shared demo;
 * they get the sign-in page, also after a reload or when their thirty days are over.
 */
const KEY = "buildflow.signedIn";
export function rememberSignedIn(): void {
  try {
    window.localStorage.setItem(KEY, "1");
  } catch {
    /* storage refused: they see the demo and sign in from there, as before */
  }
}
/** Whether somebody was, once. */
export function forgetSignedIn(): boolean {
  try {
    const was = window.localStorage.getItem(KEY) !== null;
    window.localStorage.removeItem(KEY);
    return was;
  } catch {
    return false;
  }
}
