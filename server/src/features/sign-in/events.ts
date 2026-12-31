/**
 * Everything that happens to somebody's sign-in goes through reportSignInEvent, and nowhere else. service.ts hands each one on to the
 * history of changes (history.ts); anything else that wants to know listens with onSignInEvent.
 *
 * An event never holds a code, a key, a password or an address, so whatever listens can keep it as it is.
 */
export type SignInWay = "signup" | "password" | "google" | "microsoft" | "reset" | "invite";

export type SignInEventKind =
  | "signed-in"
  | "second-step-on"
  | "second-step-off"
  | "second-step-locked" // too many wrong codes
  | "backup-code-used"
  | "backup-codes-made"
  | "password-changed"
  | "email-changed"
  | "device-signed-out"
  | "lost-phone-started"
  | "lost-phone-stopped";

export type SignInEvent = {
  kind: SignInEventKind;
  accountId: string;
  /** The workspace it happened in, or the login's own. */
  orgId: string;
  at: string;
  /** "Chrome on a Mac": where it was done, or for device-signed-out what was signed out. */
  device?: string;
  way?: SignInWay;
  /** Second step off: by the person, or because the wait after a lost phone was over. */
  because?: "asked" | "lost-phone";
  /** Devices signed out at once. */
  count?: number;
};

const listeners = new Set<(event: SignInEvent) => void>();

/** Hear every event from now on. Returns the way to stop. */
export function onSignInEvent(listener: (event: SignInEvent) => void): () => void {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

export function reportSignInEvent(event: Omit<SignInEvent, "at">): SignInEvent {
  const whole: SignInEvent = { ...event, at: new Date().toISOString() };
  if (process.env.NODE_ENV !== "test") console.log(`[sign-in] ${whole.kind} ${whole.accountId}${whole.way ? ` (${whole.way})` : ""}`);
  for (const listener of listeners) {
    try {
      listener(whole);
    } catch (error) {
      // whoever listens never stops somebody from signing in
      console.error("[sign-in] a listener failed:", error instanceof Error ? error.message : error);
    }
  }
  return whole;
}
