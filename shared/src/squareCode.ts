/**
 * The square code (QR code) a phone scans, drawn by code of our own: no package and no outside service, because what it holds is a key.
 *
 * It follows ISO/IEC 18004: text as bytes, error correction level M (about 15 % may be dirty or covered), sizes 1 to 20, which is up to
 * 666 characters. squareCode() answers the dark and light squares, row by row, without the empty edge; whoever draws it leaves four
 * squares free on every side.
 */

/** For each size, level M: check bytes in a block, and how many blocks. */
const CHECK_BYTES = [10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26];
const BLOCKS = [1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16];
const LARGEST = CHECK_BYTES.length;
/** Level M in the format bits. */
const LEVEL_M = 0b00;

/** How many squares are left for data and check bits once the fixed patterns are drawn. */
function squaresForBits(size: number): number {
  let squares = (16 * size + 128) * size + 64;
  if (size >= 2) {
    const marks = Math.floor(size / 7) + 2;
    squares -= (25 * marks - 10) * marks - 55;
    if (size >= 7) squares -= 36;
  }
  return squares;
}

const totalBytes = (size: number) => Math.floor(squaresForBits(size) / 8);
const dataBytes = (size: number) => totalBytes(size) - CHECK_BYTES[size - 1] * BLOCKS[size - 1];

/** Where the small marks stand, on both axes. */
function markPositions(size: number): number[] {
  if (size === 1) return [];
  const count = Math.floor(size / 7) + 2;
  const step = Math.ceil((size * 4 + 4) / (count * 2 - 2)) * 2;
  const positions = [6];
  for (let at = size * 4 + 10; positions.length < count; at -= step) positions.splice(1, 0, at);
  return positions;
}

/* ── check bytes: Reed-Solomon over GF(256), polynomial 0x11d ─────────────── */

function multiply(a: number, b: number): number {
  let product = 0;
  for (let bit = 7; bit >= 0; bit -= 1) {
    product = (product << 1) ^ ((product >>> 7) * 0x11d);
    product ^= ((b >>> bit) & 1) * a;
  }
  return product;
}

function generator(degree: number): number[] {
  const terms = new Array<number>(degree).fill(0);
  terms[degree - 1] = 1;
  let root = 1;
  for (let i = 0; i < degree; i += 1) {
    for (let j = 0; j < degree; j += 1) {
      terms[j] = multiply(terms[j], root);
      if (j + 1 < degree) terms[j] ^= terms[j + 1];
    }
    root = multiply(root, 2);
  }
  return terms;
}

function checkBytes(data: number[], terms: number[]): number[] {
  const rest = terms.map(() => 0);
  for (const byte of data) {
    const factor = byte ^ (rest.shift() ?? 0);
    rest.push(0);
    terms.forEach((term, i) => (rest[i] ^= multiply(term, factor)));
  }
  return rest;
}

/* ── the bytes, in the order they are laid down ───────────────────────────── */

function codewords(bytes: Uint8Array, size: number): number[] {
  const bits: number[] = [];
  const push = (value: number, length: number) => {
    for (let i = length - 1; i >= 0; i -= 1) bits.push((value >>> i) & 1);
  };
  push(0b0100, 4); // "what follows is bytes"
  push(bytes.length, size < 10 ? 8 : 16);
  bytes.forEach((byte) => push(byte, 8));
  const room = dataBytes(size) * 8;
  push(0, Math.min(4, room - bits.length));
  push(0, (8 - (bits.length % 8)) % 8);
  for (let pad = 0xec; bits.length < room; pad ^= 0xec ^ 0x11) push(pad, 8);

  const data: number[] = [];
  for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(""), 2));

  // cut into blocks, the shorter ones first, each with check bytes of its own, then taken in turns
  const count = BLOCKS[size - 1];
  const check = CHECK_BYTES[size - 1];
  const total = totalBytes(size);
  const short = count - (total % count);
  const shortData = Math.floor(total / count) - check;
  const terms = generator(check);
  const blocks: Array<{ data: number[]; check: number[] }> = [];
  for (let i = 0, at = 0; i < count; i += 1) {
    const length = shortData + (i < short ? 0 : 1);
    const part = data.slice(at, at + length);
    at += length;
    blocks.push({ data: part, check: checkBytes(part, terms) });
  }
  const out: number[] = [];
  for (let i = 0; i <= shortData; i += 1) for (const block of blocks) if (i < block.data.length) out.push(block.data[i]);
  for (let i = 0; i < check; i += 1) for (const block of blocks) out.push(block.check[i]);
  return out;
}

/* ── the picture ──────────────────────────────────────────────────────────── */

const MASKS: Array<(x: number, y: number) => boolean> = [
  (x, y) => (x + y) % 2 === 0,
  (_x, y) => y % 2 === 0,
  (x) => x % 3 === 0,
  (x, y) => (x + y) % 3 === 0,
  (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
  (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
  (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0,
  (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0
];

/** How hard a picture is to read: long runs, blocks, shapes like the corners, and too much of one color. The lowest is used. */
function hardness(rows: boolean[][]): number {
  const n = rows.length;
  let score = 0;
  const line = (at: (i: number) => boolean) => {
    let run = 1;
    for (let i = 1; i <= n; i += 1) {
      if (i < n && at(i) === at(i - 1)) run += 1;
      else {
        if (run >= 5) score += run - 2;
        run = 1;
      }
    }
    // 1011101 with four light squares on one side, the edge counting as light
    const dark = (i: number) => i >= 0 && i < n && at(i);
    for (let i = 0; i + 7 <= n; i += 1) {
      const corner = dark(i) && !dark(i + 1) && dark(i + 2) && dark(i + 3) && dark(i + 4) && !dark(i + 5) && dark(i + 6);
      if (!corner) continue;
      if (![1, 2, 3, 4].some((k) => dark(i - k))) score += 40;
      if (![7, 8, 9, 10].some((k) => dark(i + k))) score += 40;
    }
  };
  let darkOnes = 0;
  for (let i = 0; i < n; i += 1) {
    line((j) => rows[i][j]);
    line((j) => rows[j][i]);
    for (let j = 0; j < n; j += 1) {
      if (rows[i][j]) darkOnes += 1;
      if (i + 1 < n && j + 1 < n && rows[i][j] === rows[i][j + 1] && rows[i][j] === rows[i + 1][j] && rows[i][j] === rows[i + 1][j + 1])
        score += 3;
    }
  }
  return score + Math.floor(Math.abs((darkOnes * 20) / (n * n) - 10)) * 10;
}

/** The squares of `text`: true is dark. Throws when the text is too long to fit. */
export function squareCode(text: string): boolean[][] {
  const bytes = new TextEncoder().encode(text);
  let size = 1;
  while (size <= LARGEST && 4 + (size < 10 ? 8 : 16) + bytes.length * 8 > dataBytes(size) * 8) size += 1;
  if (size > LARGEST) throw new Error("That is too long for a square code.");

  const n = size * 4 + 17;
  const rows = Array.from({ length: n }, () => new Array<boolean>(n).fill(false));
  const fixed = Array.from({ length: n }, () => new Array<boolean>(n).fill(false));
  const set = (x: number, y: number, dark: boolean) => {
    if (x < 0 || y < 0 || x >= n || y >= n) return;
    rows[y][x] = dark;
    fixed[y][x] = true;
  };

  for (let i = 0; i < n; i += 1) {
    set(6, i, i % 2 === 0);
    set(i, 6, i % 2 === 0);
  }
  for (const [cx, cy] of [
    [3, 3],
    [n - 4, 3],
    [3, n - 4]
  ])
    for (let dy = -4; dy <= 4; dy += 1)
      for (let dx = -4; dx <= 4; dx += 1) {
        const ring = Math.max(Math.abs(dx), Math.abs(dy));
        set(cx + dx, cy + dy, ring !== 2 && ring !== 4);
      }
  const marks = markPositions(size);
  marks.forEach((cx, i) =>
    marks.forEach((cy, j) => {
      const last = marks.length - 1;
      if ((i === 0 && j === 0) || (i === 0 && j === last) || (i === last && j === 0)) return;
      for (let dy = -2; dy <= 2; dy += 1)
        for (let dx = -2; dx <= 2; dx += 1) set(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
    })
  );
  if (size >= 7) {
    let rest = size;
    for (let i = 0; i < 12; i += 1) rest = (rest << 1) ^ ((rest >>> 11) * 0x1f25);
    const bits = (size << 12) | rest;
    for (let i = 0; i < 18; i += 1) {
      const dark = ((bits >>> i) & 1) === 1;
      const a = n - 11 + (i % 3);
      const b = Math.floor(i / 3);
      set(a, b, dark);
      set(b, a, dark);
    }
  }
  const format = (mask: number) => {
    const data = (LEVEL_M << 3) | mask;
    let rest = data;
    for (let i = 0; i < 10; i += 1) rest = (rest << 1) ^ ((rest >>> 9) * 0x537);
    const bits = ((data << 10) | rest) ^ 0x5412;
    const bit = (i: number) => ((bits >>> i) & 1) === 1;
    for (let i = 0; i <= 5; i += 1) set(8, i, bit(i));
    set(8, 7, bit(6));
    set(8, 8, bit(7));
    set(7, 8, bit(8));
    for (let i = 9; i < 15; i += 1) set(14 - i, 8, bit(i));
    for (let i = 0; i < 8; i += 1) set(n - 1 - i, 8, bit(i));
    for (let i = 8; i < 15; i += 1) set(8, n - 15 + i, bit(i));
    set(8, n - 8, true);
  };
  format(0); // keeps its squares free; the real one is drawn once the mask is chosen

  // two columns at a time from the right, up and down in turns
  const laid = codewords(bytes, size);
  let at = 0;
  for (let right = n - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let step = 0; step < n; step += 1) {
      const up = ((right + 1) & 2) === 0;
      const y = up ? n - 1 - step : step;
      for (const x of [right, right - 1]) {
        if (fixed[y][x] || at >= laid.length * 8) continue;
        rows[y][x] = ((laid[at >>> 3] >>> (7 - (at & 7))) & 1) === 1;
        at += 1;
      }
    }
  }

  const turn = (mask: number) => {
    for (let y = 0; y < n; y += 1) for (let x = 0; x < n; x += 1) if (!fixed[y][x] && MASKS[mask](x, y)) rows[y][x] = !rows[y][x];
  };
  let best = 0;
  let lowest = Infinity;
  for (let mask = 0; mask < MASKS.length; mask += 1) {
    turn(mask);
    format(mask);
    const score = hardness(rows);
    if (score < lowest) [best, lowest] = [mask, score];
    turn(mask); // and back
  }
  turn(best);
  format(best);
  return rows;
}

/** The dark squares as one SVG path, for a picture with four free squares on every side: viewBox `0 0 ${side} ${side}`. */
export function squareCodePath(text: string): { path: string; side: number } {
  const rows = squareCode(text);
  let path = "";
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x += 1) {
      if (!row[x]) continue;
      let wide = 1;
      while (row[x + wide]) wide += 1;
      path += `M${x + 4} ${y + 4}h${wide}v1h-${wide}z`;
      x += wide;
    }
  });
  return { path, side: rows.length + 8 };
}
