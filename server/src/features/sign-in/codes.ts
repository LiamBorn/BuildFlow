/**
 * The codes of the second step, on Node's own crypto: the six digits a phone app shows, the backup codes, and the lock the phone
 * app's key is kept under. Nothing here touches the database or writes to a log.
 */
import crypto from "node:crypto";
import { BACKUP_CODE_COUNT } from "@buildflow/shared";
import { secretsMatch } from "../../auth.js";

/* ── the key ──────────────────────────────────────────────────────────────── */

/** RFC 4648: what authenticator apps read. */
const BASE32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

export function toBase32(bytes: Uint8Array): string {
  let bits = "";
  for (const byte of bytes) bits += byte.toString(2).padStart(8, "0");
  let out = "";
  for (let i = 0; i < bits.length; i += 5) out += BASE32[parseInt(bits.slice(i, i + 5).padEnd(5, "0"), 2)];
  return out;
}

export function fromBase32(text: string): Buffer {
  let bits = "";
  for (const letter of text.toUpperCase().replace(/[\s=]/g, "")) {
    const value = BASE32.indexOf(letter);
    if (value < 0) throw new Error("not base32");
    bits += value.toString(2).padStart(5, "0");
  }
  const bytes: number[] = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) bytes.push(parseInt(bits.slice(i, i + 8), 2));
  return Buffer.from(bytes);
}

/** 160 bits, the length RFC 4226 recommends. */
export const newKey = () => toBase32(crypto.randomBytes(20));

/** What the square code says. The form is Google Authenticator's, which every app reads; the values are the ones all of them know. */
export function keyUri(key: string, email: string): string {
  const who = email.length > 100 ? `${email.slice(0, 97)}...` : email;
  return `otpauth://totp/BuildFlow:${encodeURIComponent(who)}?secret=${key}&issuer=BuildFlow&algorithm=SHA1&digits=6&period=30`;
}

/* ── the six digits: RFC 6238 on RFC 4226 ─────────────────────────────────── */

const HALF_MINUTE = 30_000;

export function codeAt(key: Uint8Array, step: number, digits = 6): string {
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(step));
  const mac = crypto.createHmac("sha1", key).update(counter).digest();
  const from = mac[mac.length - 1] & 0x0f;
  return String((mac.readUInt32BE(from) & 0x7fffffff) % 10 ** digits).padStart(digits, "0");
}

export const stepAt = (ms: number) => Math.floor(ms / HALF_MINUTE);

/**
 * Which half minute this code belongs to: now, the one before or the one after, for a phone whose clock is a little off (RFC 6238,
 * 5.2). `used` when that half minute, or a later one, has already let somebody in: a code works once.
 */
export function matchCode(key: string, code: string, lastStep: number, now = Date.now()): { step: number; used: boolean } | null {
  const bytes = fromBase32(key);
  const current = stepAt(now);
  let found: { step: number; used: boolean } | null = null;
  // all three are always worked out, so the time it takes says nothing
  for (const step of [current - 1, current, current + 1]) {
    if (!secretsMatch(codeAt(bytes, step), code)) continue;
    if (!found || found.used) found = { step, used: step <= lastStep };
  }
  return found;
}

/* ── backup codes ─────────────────────────────────────────────────────────── */

/** No I, L, O or U: read aloud or copied by hand they are taken for 1, 0 and V. */
const CLEAR = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
const BACKUP_LENGTH = 10;
/** The same work as for a password (auth.ts). */
const SCRYPT = { N: 16384, r: 8, p: 1 } as const;

/** Ten characters, 50 bits: "K7QF2-M9XRT". */
function newBackupCode(): string {
  const letters = [...crypto.randomBytes(BACKUP_LENGTH)].map((byte) => CLEAR[byte & 31]).join("");
  return `${letters.slice(0, 5)}-${letters.slice(5)}`;
}

const hashBackup = (code: string, salt: Buffer) =>
  `backup$${salt.toString("hex")}$${crypto.scryptSync(code.replace("-", ""), salt, 32, SCRYPT).toString("hex")}`;

/** New codes, and what is kept of them. One salt for the set, so that trying a code costs one piece of work and not eight. */
export function newBackupCodes(): { codes: string[]; hashes: string[] } {
  const codes = new Set<string>();
  while (codes.size < BACKUP_CODE_COUNT) codes.add(newBackupCode());
  const salt = crypto.randomBytes(16);
  return { codes: [...codes], hashes: [...codes].map((code) => hashBackup(code, salt)) };
}

/** Which of these hashes belongs to the code, or null. */
export function matchBackupCode(typed: string, hashes: string[]): string | null {
  const salt = hashes[0]?.split("$")[1];
  if (!salt) return null;
  const hash = hashBackup(typed, Buffer.from(salt, "hex"));
  return hashes.reduce<string | null>((found, one) => (secretsMatch(one, hash) ? one : found), null);
}

/** What somebody typed: six digits off the phone, a backup code, or neither. Spaces and dashes don't matter. */
export function readCode(raw: string): { kind: "phone" | "backup"; code: string } | null {
  const text = raw.toUpperCase().replace(/[\s-]/g, "");
  if (/^\d{6}$/.test(text)) return { kind: "phone", code: text };
  const clear = text.replace(/O/g, "0").replace(/[IL]/g, "1");
  if (clear.length === BACKUP_LENGTH && [...clear].every((letter) => CLEAR.includes(letter))) return { kind: "backup", code: clear };
  return null;
}

/* ── the lock on the key ──────────────────────────────────────────────────── */

/**
 * AES-256-GCM under a key made from BUILDFLOW_SECRET, tied to the login, so a line copied to another login doesn't open.
 *
 * Without BUILDFLOW_SECRET the key is kept as it is, the way the calendar's keys are. A lock made up at startup, which is what the
 * sign-in cookie does (oauth.ts), would be gone with the next restart and everybody's second step with it. The page says so
 * (keyLocked), production says so at startup, and a key kept open is locked the next time it is used with a secret there.
 */
const lockKey = (secret: string) => Buffer.from(crypto.hkdfSync("sha256", secret, "buildflow", "second step: phone app key, v1", 32));
const serverSecret = () => process.env.BUILDFLOW_SECRET?.trim() || null;

export const keysAreLocked = () => serverSecret() !== null;

export function lockUp(key: string, accountId: string): string {
  const secret = serverSecret();
  if (!secret) return `open:${key}`;
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", lockKey(secret), iv);
  cipher.setAAD(Buffer.from(accountId));
  const body = Buffer.concat([cipher.update(key, "utf8"), cipher.final()]);
  return `v1:${[iv, body, cipher.getAuthTag()].map((part) => part.toString("base64url")).join(":")}`;
}

/** Null when it can't be opened: another BUILDFLOW_SECRET, none, or a line that was changed. */
export function openUp(kept: string, accountId: string): string | null {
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

/** Said once at startup, in production only, like oauth.ts's stateSecretWarning. */
export function openKeysWarning(vars: { BUILDFLOW_SECRET?: string; NODE_ENV?: string } = process.env): string | null {
  if (vars.NODE_ENV !== "production" || vars.BUILDFLOW_SECRET?.trim()) return null;
  return (
    "🔐 ⚠️  BUILDFLOW_SECRET is not set, so the keys of people's authenticator apps are kept unencrypted in the database. " +
    "Set BUILDFLOW_SECRET to a long random string and keep it the same: a key locked under it can't be opened with another."
  );
}
