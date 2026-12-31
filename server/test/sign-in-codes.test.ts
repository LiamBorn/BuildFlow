/** The codes of the second step, against the published values of the standards; the lock on the key; the names of devices. */
import { afterEach, describe, expect, it } from "vitest";
import { BACKUP_CODE_COUNT, deviceName } from "@buildflow/shared";
import "../src/features/tables.js";
import {
  codeAt,
  fromBase32,
  keyUri,
  lockUp,
  matchBackupCode,
  matchCode,
  newBackupCodes,
  newKey,
  openKeysWarning,
  openUp,
  readCode,
  stepAt,
  toBase32
} from "../src/features/sign-in/codes.js";
import { describeDevice } from "../src/features/sign-in/devices.js";

const PUBLISHED_KEY = Buffer.from("12345678901234567890");

describe("the six digits", () => {
  it("are the ones RFC 6238 publishes (appendix B, SHA-1, eight digits)", () => {
    for (const [seconds, code] of [
      [59, "94287082"],
      [1111111109, "07081804"],
      [1111111111, "14050471"],
      [1234567890, "89005924"],
      [2000000000, "69279037"],
      [20000000000, "65353130"]
    ] as const) {
      expect(codeAt(PUBLISHED_KEY, stepAt(seconds * 1000), 8)).toBe(code);
      // six digits are the last six of them
      expect(codeAt(PUBLISHED_KEY, stepAt(seconds * 1000))).toBe(code.slice(2));
    }
  });

  it("are the ones RFC 4226 publishes (appendix D, six digits)", () => {
    const published = ["755224", "287082", "359152", "969429", "338314", "254676", "287922", "162583", "399871", "520489"];
    expect(published.map((_, counter) => codeAt(PUBLISHED_KEY, counter))).toEqual(published);
  });

  it("come from a key in base32, as RFC 4648 publishes it", () => {
    const published: Array<[string, string]> = [
      ["", ""],
      ["f", "MY"],
      ["fo", "MZXQ"],
      ["foo", "MZXW6"],
      ["foob", "MZXW6YQ"],
      ["fooba", "MZXW6YTB"],
      ["foobar", "MZXW6YTBOI"]
    ];
    for (const [plain, coded] of published) {
      expect(toBase32(Buffer.from(plain))).toBe(coded);
      expect(fromBase32(coded).toString()).toBe(plain);
    }
    expect(fromBase32("mzxw 6ytb oi==").toString()).toBe("foobar");
    expect(newKey()).toMatch(/^[A-Z2-7]{32}$/);
    expect(newKey()).not.toBe(newKey());
  });

  it("count for the half minute before and after, and only once", () => {
    const key = newKey();
    const now = Date.UTC(2027, 0, 4, 9, 0, 10);
    const step = stepAt(now);
    const code = (at: number) => codeAt(fromBase32(key), at);
    expect(matchCode(key, code(step), 0, now)).toEqual({ step, used: false });
    expect(matchCode(key, code(step - 1), 0, now)).toEqual({ step: step - 1, used: false });
    expect(matchCode(key, code(step + 1), 0, now)).toEqual({ step: step + 1, used: false });
    expect(matchCode(key, code(step - 2), 0, now)).toBeNull();
    expect(matchCode(key, code(step + 2), 0, now)).toBeNull();
    // the same one again, and an older one after a newer one
    expect(matchCode(key, code(step), step, now)).toEqual({ step, used: true });
    expect(matchCode(key, code(step - 1), step, now)).toEqual({ step: step - 1, used: true });
    expect(matchCode(key, code(step + 1), step, now)).toEqual({ step: step + 1, used: false });
  });

  it("are told apart from backup codes, however they are typed", () => {
    expect(readCode(" 123 456 ")).toEqual({ kind: "phone", code: "123456" });
    expect(readCode("k7qf2-m9xrt")).toEqual({ kind: "backup", code: "K7QF2M9XRT" });
    expect(readCode("O1IL2 34567")).toEqual({ kind: "backup", code: "0111234567" });
    for (const other of ["", "12345", "1234567", "abcdef", "K7QF2-M9XR", "K7QF2-M9XR!", "１２３４５６"]) expect(readCode(other)).toBeNull();
  });

  it("are asked for in the form every authenticator app reads", () => {
    const uri = new URL(keyUri("ABC", "sam+x@example.com"));
    expect(uri.protocol + uri.host + decodeURIComponent(uri.pathname)).toBe("otpauth:totp/BuildFlow:sam+x@example.com");
    expect(Object.fromEntries(uri.searchParams)).toEqual({
      secret: "ABC",
      issuer: "BuildFlow",
      algorithm: "SHA1",
      digits: "6",
      period: "30"
    });
  });
});

describe("backup codes", () => {
  it("are kept as hashes only, and found again", () => {
    const { codes, hashes } = newBackupCodes();
    expect(codes).toHaveLength(BACKUP_CODE_COUNT);
    expect(new Set(codes).size).toBe(BACKUP_CODE_COUNT);
    for (const [i, code] of codes.entries()) {
      expect(code).toMatch(/^[0-9A-HJKMNP-TV-Z]{5}-[0-9A-HJKMNP-TV-Z]{5}$/);
      expect(hashes.join()).not.toContain(code.replace("-", ""));
      expect(matchBackupCode(readCode(code)!.code, hashes)).toBe(hashes[i]);
    }
    expect(matchBackupCode("0000000000", hashes)).toBeNull();
    expect(matchBackupCode("0000000000", [])).toBeNull();
  });
});

describe("the lock on the key", () => {
  const before = process.env.BUILDFLOW_SECRET;
  afterEach(() => {
    if (before === undefined) delete process.env.BUILDFLOW_SECRET;
    else process.env.BUILDFLOW_SECRET = before;
  });

  it("opens with the same secret and for the same login only", () => {
    process.env.BUILDFLOW_SECRET = "a long test secret";
    const kept = lockUp("JBSWY3DPEHPK3PXP", "acct-1");
    expect(kept).toMatch(/^v1:/);
    expect(kept).not.toContain("JBSWY3DPEHPK3PXP");
    expect(lockUp("JBSWY3DPEHPK3PXP", "acct-1")).not.toBe(kept);
    expect(openUp(kept, "acct-1")).toBe("JBSWY3DPEHPK3PXP");
    expect(openUp(kept, "acct-2")).toBeNull();
    const [version, iv, body, tag] = kept.split(":");
    const changed = Buffer.from(body, "base64url");
    changed[0] ^= 1;
    expect(openUp([version, iv, changed.toString("base64url"), tag].join(":"), "acct-1")).toBeNull();
    expect(openUp([version, iv, body, tag.slice(0, 6)].join(":"), "acct-1")).toBeNull();
    process.env.BUILDFLOW_SECRET = "another one";
    expect(openUp(kept, "acct-1")).toBeNull();
    delete process.env.BUILDFLOW_SECRET;
    expect(openUp(kept, "acct-1")).toBeNull();
  });

  it("isn't there without a secret, and production says so", () => {
    delete process.env.BUILDFLOW_SECRET;
    expect(lockUp("JBSWY3DPEHPK3PXP", "acct-1")).toBe("open:JBSWY3DPEHPK3PXP");
    expect(openUp("open:JBSWY3DPEHPK3PXP", "acct-1")).toBe("JBSWY3DPEHPK3PXP");
    expect(openKeysWarning({ NODE_ENV: "production" })).toContain("BUILDFLOW_SECRET");
    expect(openKeysWarning({ NODE_ENV: "production", BUILDFLOW_SECRET: "x" })).toBeNull();
    expect(openKeysWarning({ NODE_ENV: "development" })).toBeNull();
  });
});

describe("the names of devices", () => {
  const mac = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko)";
  it("are the words people use", () => {
    for (const [agent, name] of [
      [`${mac} Chrome/143.0.0.0 Safari/537.36`, "Chrome on a Mac"],
      [`${mac} Chrome/143.0.0.0 Safari/537.36 Edg/143.0.0.0`, "Edge on a Mac"],
      [
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/19.1 Safari/605.1.15",
        "Safari on a Mac"
      ],
      [
        "Mozilla/5.0 (iPhone; CPU iPhone OS 19_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/19.1 Mobile/15E148 Safari/604.1",
        "Safari on an iPhone"
      ],
      [
        "Mozilla/5.0 (iPhone; CPU iPhone OS 19_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/143.0 Mobile/15E148 Safari/604.1",
        "Chrome on an iPhone"
      ],
      [
        "Mozilla/5.0 (iPad; CPU OS 19_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/19.1 Mobile/15E148 Safari/604.1",
        "Safari on an iPad"
      ],
      [
        "Mozilla/5.0 (Linux; Android 16; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36",
        "Chrome on an Android phone"
      ],
      [
        "Mozilla/5.0 (Linux; Android 16; SM-X910) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/29.0 Chrome/136.0.0.0 Safari/537.36",
        "Samsung Internet on an Android tablet"
      ],
      ["Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:146.0) Gecko/20100101 Firefox/146.0", "Firefox on Windows"],
      ["Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36", "Chrome on Linux"],
      [
        "Mozilla/5.0 (X11; CrOS x86_64 14541.0.0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36",
        "Chrome on a Chromebook"
      ],
      ["curl/8.4.0", "an unknown device"]
    ])
      expect(deviceName(describeDevice(agent))).toBe(name);
    expect(describeDevice(undefined)).toEqual({ browser: null, system: null, deviceKind: null });
  });
});
