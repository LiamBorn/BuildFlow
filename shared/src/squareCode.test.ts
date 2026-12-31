import { describe, expect, it } from "vitest";
import { squareCode, squareCodePath } from "./squareCode";

/**
 * Reads a square code back, the way a phone does once it has found the squares. Written apart from squareCode.ts on purpose: it takes
 * nothing from it, and the numbers are the ones printed in ISO/IEC 18004, where squareCode.ts works most of them out.
 */
const DATA_BYTES_M = [16, 28, 44, 64, 86, 108, 124, 154, 182, 216, 254, 290, 334, 365, 415, 453, 507, 563, 627, 669];
const ALL_BYTES = [26, 44, 70, 100, 134, 172, 196, 242, 292, 346, 404, 466, 532, 581, 655, 733, 815, 901, 991, 1085];
const BLOCKS_M = [1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16];
// prettier-ignore
const MARKS = [[], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50], [6, 30, 54], [6, 32, 58], [6, 34, 62],
  [6, 26, 46, 66], [6, 26, 48, 70], [6, 26, 50, 74], [6, 30, 54, 78], [6, 30, 56, 82], [6, 30, 58, 86], [6, 34, 62, 90]];
/** The fifteen format bits for level M and masks 0 to 7, as printed (annex C). */
// prettier-ignore
const FORMAT_M = ["101010000010010", "101000100100101", "101111001111100", "101101101001011", "100010111111001", "100000011001110", "100111110010111", "100101010100000"];

const EXP: number[] = [1];
for (let i = 1; i < 255; i += 1) EXP[i] = EXP[i - 1] * 2 > 255 ? (EXP[i - 1] * 2) ^ 0x11d : EXP[i - 1] * 2;
const LOG = new Map(EXP.map((value, power) => [value, power]));
const times = (a: number, b: number) => (a && b ? EXP[(LOG.get(a)! + LOG.get(b)!) % 255] : 0);

function readBack(rows: boolean[][]): { text: string; size: number; mask: number } {
  const n = rows.length;
  const size = (n - 17) / 4;
  const at = (x: number, y: number) => (rows[y][x] ? "1" : "0");

  // the format, from both places it is written
  let first = "";
  for (const x of [0, 1, 2, 3, 4, 5, 7, 8]) first += at(x, 8);
  for (const y of [7, 5, 4, 3, 2, 1, 0]) first += at(8, y);
  let second = "";
  for (let i = 1; i <= 7; i += 1) second += at(8, n - i);
  for (let i = 8; i >= 1; i -= 1) second += at(n - i, 8);
  expect(second).toBe(first);
  const mask = FORMAT_M.indexOf(first);
  expect(mask, "a known format, level M").toBeGreaterThanOrEqual(0);
  expect(at(8, n - 8)).toBe("1");

  const corner = (x: number, y: number) => (x < 9 && y < 9) || (x >= n - 8 && y < 9) || (x < 9 && y >= n - 8);
  const marks = MARKS[size - 1];
  const inMark = (x: number, y: number) =>
    marks.some((cx) =>
      marks.some(
        (cy) => !(cx < 9 && cy < 9) && !(cx > n - 9 && cy < 9) && !(cx < 9 && cy > n - 9) && Math.abs(x - cx) < 3 && Math.abs(y - cy) < 3
      )
    );
  const inSizeBits = (x: number, y: number) => size >= 7 && ((x < 6 && y >= n - 11 && y < n - 8) || (y < 6 && x >= n - 11 && x < n - 8));
  const flip = [
    (x: number, y: number) => (y + x) % 2 === 0,
    (_x: number, y: number) => y % 2 === 0,
    (x: number) => x % 3 === 0,
    (x: number, y: number) => (y + x) % 3 === 0,
    (x: number, y: number) => (Math.floor(y / 2) + Math.floor(x / 3)) % 2 === 0,
    (x: number, y: number) => ((y * x) % 2) + ((y * x) % 3) === 0,
    (x: number, y: number) => (((y * x) % 2) + ((y * x) % 3)) % 2 === 0,
    (x: number, y: number) => (((y + x) % 2) + ((y * x) % 3)) % 2 === 0
  ][mask];

  let bits = "";
  let up = true;
  for (let right = n - 1; right > 0; right -= 2) {
    if (right === 6) right -= 1;
    for (let i = 0; i < n; i += 1) {
      const y = up ? n - 1 - i : i;
      for (const x of [right, right - 1]) {
        if (x === 6 || y === 6 || corner(x, y) || inMark(x, y) || inSizeBits(x, y)) continue;
        bits += rows[y][x] !== flip(x, y) ? "1" : "0";
      }
    }
    up = !up;
  }
  const bytes = (bits.match(/.{8}/g) ?? []).map((byte) => parseInt(byte, 2));
  expect(bytes.length).toBe(ALL_BYTES[size - 1]);

  // apart again into blocks, and every block has to add up
  const count = BLOCKS_M[size - 1];
  const data = DATA_BYTES_M[size - 1];
  const long = data % count;
  const blocks = Array.from({ length: count }, (_, i) => ({
    room: Math.floor(data / count) + (i >= count - long ? 1 : 0),
    bytes: [] as number[]
  }));
  let next = 0;
  for (let i = 0; i < Math.ceil(data / count); i += 1) for (const block of blocks) if (i < block.room) block.bytes.push(bytes[next++]);
  const message = blocks.flatMap((block) => block.bytes);
  while (next < bytes.length) for (const block of blocks) block.bytes.push(bytes[next++]);
  const check = (ALL_BYTES[size - 1] - data) / count;
  for (const block of blocks)
    for (let power = 0; power < check; power += 1)
      expect(
        block.bytes.reduce((sum, byte) => times(sum, EXP[power]) ^ byte, 0),
        "the check bytes fit"
      ).toBe(0);

  const stream = message.map((byte) => byte.toString(2).padStart(8, "0")).join("");
  expect(stream.slice(0, 4), "holds bytes").toBe("0100");
  const wide = size < 10 ? 8 : 16;
  const length = parseInt(stream.slice(4, 4 + wide), 2);
  const text = Array.from({ length }, (_, i) => parseInt(stream.slice(4 + wide + i * 8, 12 + wide + i * 8), 2));
  return { text: new TextDecoder().decode(new Uint8Array(text)), size, mask };
}

const key = "JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP";
const uri = (email: string) =>
  `otpauth://totp/BuildFlow:${encodeURIComponent(email)}?secret=${key}&issuer=BuildFlow&algorithm=SHA1&digits=6&period=30`;

describe("the square code", () => {
  it("reads back as the text that went in, in every size", () => {
    const sizes = new Set<number>();
    for (let length = 1; length <= 666; length += length < 60 ? 1 : 7) {
      const text = Array.from({ length }, (_, i) => String.fromCharCode(33 + ((i * 7 + length) % 90))).join("");
      const back = readBack(squareCode(text));
      expect(back.text).toBe(text);
      sizes.add(back.size);
    }
    expect([...sizes].sort((a, b) => a - b)).toEqual(Array.from({ length: 20 }, (_, i) => i + 1));
  });

  it("holds what an authenticator app needs, also for a long address", () => {
    for (const email of ["sam@example.com", "a+b@example.com", `${"long.name.".repeat(9)}@example.com`, "zoë@example.com"])
      expect(readBack(squareCode(uri(email))).text).toBe(uri(email));
  });

  it("uses a size only when the smaller one is too small", () => {
    expect(squareCode("x".repeat(14))).toHaveLength(21);
    expect(squareCode("x".repeat(15))).toHaveLength(25);
    expect(squareCode("x".repeat(666))).toHaveLength(97);
    expect(() => squareCode("x".repeat(667))).toThrow("too long");
  });

  it("draws the same squares as one path, with four free squares around them", () => {
    const rows = squareCode(uri("sam@example.com"));
    const { path, side } = squareCodePath(uri("sam@example.com"));
    expect(side).toBe(rows.length + 8);
    const drawn = Array.from({ length: side }, () => new Array<boolean>(side).fill(false));
    for (const [, x, y, wide] of path.matchAll(/M(\d+) (\d+)h(\d+)v1h-\d+z/g))
      for (let i = 0; i < Number(wide); i += 1) drawn[Number(y)][Number(x) + i] = true;
    expect(drawn.slice(4, -4).map((row) => row.slice(4, -4))).toEqual(rows);
    expect(drawn.flat().filter(Boolean)).toHaveLength(rows.flat().filter(Boolean).length);
  });
});
