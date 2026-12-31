/** Settings › Security: what the server tells the page about somebody's own login. Never a key, a code or a password. */

export type SignedInDevice = {
  id: string;
  /** The browser that asked. */
  thisOne: boolean;
  /** "Chrome", "Safari"… Null for a sign-in from before 2026-12-31 that hasn't been used since. */
  browser: string | null;
  /** "Mac", "iPhone", "Windows"… */
  system: string | null;
  kind: "computer" | "phone" | "tablet" | null;
  signedInAt: string;
  /** Written at most once an hour. */
  lastUsedAt: string | null;
};

/**
 * What the server wants to see before it changes something: the password; for a login without one (Google, Microsoft) a code from the
 * phone; and without either, a sign-in of the last minutes.
 */
export type SecurityProof = "password" | "code" | "just-signed-in" | "sign-in-again";

/** "Chrome on a Mac", or what is known of it. */
export function deviceName({ browser, system }: Pick<SignedInDevice, "browser" | "system">): string {
  if (!browser || !system) return browser ?? system ?? "an unknown device";
  if (system === "Windows" || system === "Linux") return `${browser} on ${system}`;
  return `${browser} on ${/^[AEIOUi]/.test(system) ? "an" : "a"} ${system}`;
}

export type SecurityStatus = {
  /** The shared demo login: nothing here can be changed. */
  demo: boolean;
  email: string;
  proof: SecurityProof;
  /** Signs in with this as well, or only. */
  provider: "google" | "microsoft" | null;
  password: { has: boolean; changedAt: string | null };
  twoStep: {
    on: boolean;
    since: string | null;
    backupCodesLeft: number;
    /** False: the server has no secret key (BUILDFLOW_SECRET), so the phone app's key is kept as it is. */
    keyLocked: boolean;
    /** Somebody said the phone is gone: from this moment on one can sign in without the second step. */
    lostPhoneReadyAt: string | null;
  };
  devices: SignedInDevice[];
  /** Connected through BuildFlow for Mac: another list, under Devices. */
  macs: number;
};

/** What the sign-in page is told while it waits for the second step. */
export type SecondStepWaiting = { lostPhoneReadyAt: string | null };

/** How many days somebody without phone and codes waits. */
export const LOST_PHONE_DAYS = 3;
export const BACKUP_CODE_COUNT = 8;
