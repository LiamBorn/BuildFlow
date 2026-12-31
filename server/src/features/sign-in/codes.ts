/**
 * The codes of the second step, on Node's own crypto: the six digits a phone app shows, the backup codes, and the lock the phone
 * app's key is kept under. Nothing here touches the database or writes to a log.
 */
import crypto from "node:crypto";
import { BACKUP_CODE_COUNT } from "@buildflow/shared";
import { secretsMatch } from "../../auth.js";
import { keyLock } from "../../keyLock.js";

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

/** Without BUILDFLOW_SECRET the key is kept readable, and the page says so (keyLocked). The lock itself is in keyLock.ts. */
export const { lockUp, openUp } = keyLock("second step: phone app key, v1");
export { keysAreLocked, openKeysWarning } from "../../keyLock.js";
