/**
 * The lock on keys that have to be kept in a form they can be read in again: the phone app's key of two-step sign-in and a connected
 * calendar's keys. (Passwords and backup codes are only ever compared, so they are hashed instead.) Nothing here touches the
 * database or writes to a log.
 */
import crypto from "node:crypto";

const serverSecret = () => process.env.BUILDFLOW_SECRET?.trim() || null;

export const keysAreLocked = () => serverSecret() !== null;

/**
 * AES-256-GCM under a key made from BUILDFLOW_SECRET, tied to the login, so a line copied to another login doesn't open. Each
 * `purpose` gets a lock of its own, so a line copied to another table doesn't either. Never change a purpose: it is part of the key.
 *
 * Without BUILDFLOW_SECRET a key is kept as it is, marked `open:`. A lock made up at startup, which is what the sign-in cookie does
 * (oauth.ts), would be gone with the next restart and everything locked under it too. Production says so at startup, and a key kept
 * open is locked the next time it is used with a secret there.
 */
export function keyLock(purpose: string) {
  const lockKey = (secret: string) => Buffer.from(crypto.hkdfSync("sha256", secret, "buildflow", purpose, 32));
  return {
    lockUp(key: string, accountId: string): string {
      const secret = serverSecret();
      if (!secret) return `open:${key}`;
      const iv = crypto.randomBytes(12);
      const cipher = crypto.createCipheriv("aes-256-gcm", lockKey(secret), iv);
      cipher.setAAD(Buffer.from(accountId));
      const body = Buffer.concat([cipher.update(key, "utf8"), cipher.final()]);
      return `v1:${[iv, body, cipher.getAuthTag()].map((part) => part.toString("base64url")).join(":")}`;
    },

    /** Null when it can't be opened: another BUILDFLOW_SECRET, none, or a line that was changed. */
    openUp(kept: string, accountId: string): string | null {
      if (kept.startsWith("open:")) return kept.slice(5);
      const secret = serverSecret();
      const [version, iv, body, tag] = kept.split(":");
      if (version !== "v1" || !iv || !body || !tag || !secret) return null;
      try {
        const decipher = crypto.createDecipheriv("aes-256-gcm", lockKey(secret), Buffer.from(iv, "base64url"), { authTagLength: 16 });
        decipher.setAAD(Buffer.from(accountId));
        decipher.setAuthTag(Buffer.from(tag, "base64url"));
        return Buffer.concat([decipher.update(Buffer.from(body, "base64url")), decipher.final()]).toString("utf8");
      } catch {
        return null;
      }
    }
  };
}

/** Said once at startup, in production only, like oauth.ts's stateSecretWarning. */
export function openKeysWarning(vars: { BUILDFLOW_SECRET?: string; NODE_ENV?: string } = process.env): string | null {
  if (vars.NODE_ENV !== "production" || vars.BUILDFLOW_SECRET?.trim()) return null;
  return (
    "🔐 ⚠️  BUILDFLOW_SECRET is not set, so the keys of people's authenticator apps and calendars are kept unencrypted in the " +
    "database. Set BUILDFLOW_SECRET to a long random string and keep it the same: a key locked under it can't be opened with another."
  );
}
