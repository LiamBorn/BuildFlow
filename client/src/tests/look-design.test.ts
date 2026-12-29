/**
 * What the new look promises about colour, focus and movement (client/src/look). The same guarantees design-language and
 * motion-language hold for today's sheets, on Recastable's numbers: jsdom applies no CSS, so these read the sheets themselves.
 */
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import postcss, { type AtRule, type Rule } from "postcss";
import { afterEach, describe, expect, it, vi } from "vitest";
import { play, still } from "../look/motion";

const LOOK = join(dirname(fileURLToPath(import.meta.url)), "..", "look");
const sheets = readdirSync(LOOK, { recursive: true })
  .filter((name) => name.endsWith(".css"))
  .map((name) => ({ name, root: postcss.parse(readFileSync(join(LOOK, name), "utf8")) }));
const tokens = sheets.find((sheet) => sheet.name === "tokens.css")!.root;
const ROOT = 'html[data-look="recastable"]';

type Tokens = Record<string, string>;
/** The --rc- names one mode and one theme end up with, in the order the sheet writes them. */
function palette(mode: "dark" | "light", theme: string): Tokens {
  const applies = [
    ROOT,
    `${ROOT}[data-rc-mode="${mode}"]`,
    `${ROOT}[data-rc-theme="${theme}"]`,
    `${ROOT}[data-rc-theme="${theme}"][data-rc-mode="${mode}"]`
  ];
  const out: Tokens = {};
  tokens.each((node) => {
    if (node.type !== "rule" || !applies.includes(node.selector.replace(/\s+/g, " "))) return;
    node.walkDecls(/^--/, (decl) => {
      out[decl.prop] = decl.value;
    });
  });
  return out;
}
const THEMES = ["blue", "red", "green", "yellow"];
const PALETTES = (["dark", "light"] as const).flatMap((mode) => THEMES.map((theme) => ({ mode, theme, set: palette(mode, theme) })));

const rgb = (value: string) => {
  const hex = /^#([0-9a-f]{6})$/i.exec(value)?.[1];
  if (!hex) throw new Error(`not a plain colour: ${value}`);
  return [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
};
const luminance = (value: string) => {
  const [r, g, b] = rgb(value).map((v) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
/** How far apart two colours are to the eye (CIE Lab distance; about 10 is plainly another colour). */
const lab = (value: string) => {
  const [r, g, b] = rgb(value).map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const x = f((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047);
  const y = f(0.2126 * r + 0.7152 * g + 0.0722 * b);
  const z = f((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
};
const apart = (a: string, b: string) => Math.hypot(...lab(a).map((v, i) => v - lab(b)[i]));

/** Every pair of a list that fails, named, so a failure says which colour to look at. */
const failing = (pairs: (set: Tokens) => [string, string][], least: number) =>
  PALETTES.flatMap(({ mode, theme, set }) =>
    pairs(set)
      .map(([ink, ground]) => ({ ink, ground, ratio: contrast(set[ink], set[ground]) }))
      .filter(({ ratio }) => ratio < least)
      .map(({ ink, ground, ratio }) => `${mode} ${theme}: ${ink} on ${ground} ${ratio.toFixed(2)}`)
  );

describe("the new look's colours can be read", () => {
  const GROUNDS = ["--rc-bg", "--rc-panel", "--rc-raised", "--rc-field", "--rc-card", "--rc-inner"];

  it("reads a palette for both modes and all four colour sets", () => {
    expect(PALETTES).toHaveLength(8);
    expect(palette("dark", "blue")["--rc-bg"]).toBe("#181818");
    expect(palette("light", "blue")["--rc-bg"]).toBe("#ffffff");
    expect(palette("dark", "red")["--rc-accent"]).toBe("#c41e4a");
    expect(palette("light", "red")["--rc-link"]).toBe("#b01b43");
  });

  it("holds 4.5 to 1 for every word on every ground a page is made of", () => {
    expect(
      failing(
        () =>
          ["--rc-ink", "--rc-ink-soft", "--rc-muted", "--rc-link"].flatMap((ink) =>
            GROUNDS.map((ground): [string, string] => [ink, ground])
          ),
        4.5
      )
    ).toEqual([]);
  });

  it("holds 4.5 to 1 for each status word on its own wash", () => {
    const own: [string, string][] = ["ok", "warn", "err", "info", "orange"].map((tone) => [`--rc-${tone}`, `--rc-${tone}-bg`]);
    expect(failing(() => [...own, ["--rc-select-ink", "--rc-select"]], 4.5)).toEqual([]);
  });

  it("holds 4.5 to 1 for the white word on a filled button, at rest and under the pointer", () => {
    const weak = PALETTES.flatMap(({ mode, theme, set }) =>
      ["--rc-accent", "--rc-accent-hover"]
        .filter((fill) => contrast("#ffffff", set[fill]) < 4.5)
        .map((fill) => `${mode} ${theme}: white on ${fill}`)
    );
    expect(weak).toEqual([]);
  });

  it("never writes a word in the faint ink, which is too weak for one", () => {
    const words: string[] = [];
    for (const { name, root } of sheets)
      root.walkDecls("color", (decl) => {
        if (/--rc-faint\b/.test(decl.value)) words.push(`${name}: ${(decl.parent as Rule).selector}`);
      });
    // the only places: an icon that stands beside its word, and a control that is switched off
    expect(words.filter((where) => !/svg|:disabled|\[disabled\]|aria-disabled|placeholder|is-off/.test(where))).toEqual([]);
  });
});

describe("panels, dialogs, menus and pages take their colours from the one list", () => {
  it("writes no colour of its own, so both modes and all four colour sets reach every part", () => {
    const own: string[] = [];
    for (const { name, root } of sheets.filter((sheet) => !["tokens.css", "frame.css"].includes(sheet.name)))
      root.walkDecls((decl) => {
        for (const colour of decl.value.replace(/url\([^)]*\)/g, "").match(/#[0-9a-f]{3,8}\b|rgba?\(\s*\d[^)]*\)/gi) ?? [])
          // white on a filled button and black behind a window are the same in both modes
          if (!/^#(fff|000)$|^rgb\(0 0 0 \/ [\d.]+\)$/.test(colour))
            own.push(`${name}: ${(decl.parent as Rule).selector.replace(/\s+/g, " ")} ${colour}`);
      });
    // the round mark with a person's initials, and the grey half of the Light/Dark picture in Settings
    expect(own.filter((where) => !/#7c3aed|#8e8e96/.test(where))).toEqual([]);
  });

  it("gives every layer that opens over a page the panel's own ground and ink", () => {
    const paints: Record<string, string> = {};
    for (const { root } of sheets.filter((sheet) => ["windows.css", "parts.css", "frame.css"].includes(sheet.name)))
      root.walkDecls(/^background(-color)?$/, (decl) => {
        for (const selector of (decl.parent as Rule).selectors) paints[selector.replace(/\s+/g, " ")] ??= decl.value;
      });
    const layers = [".pdx-dialog", ".schedule-dialog", ".rc-window", ".cmdk", ".bfsel-menu", ".hs-menu"];
    const painted = Object.entries(paints);
    for (const layer of layers) {
      const found = painted.filter(
        ([selector]) => selector.includes(layer) && /var\(--rc-(panel|raised|card|drawer|bg|inner)\)/.test(paints[selector])
      );
      expect(found.length, layer).toBeGreaterThan(0);
    }
  });
});

describe("a trade is never mistaken for a status", () => {
  it("keeps the trades apart from each other, and visible on the page and on a card", () => {
    const trades = [1, 2, 3, 4, 5, 6].map((n) => `--rc-trade-${n}`);
    const close: string[] = [];
    for (const { mode, theme, set } of PALETTES.filter((entry) => entry.theme === "blue"))
      for (const [i, a] of trades.entries()) {
        for (const b of trades.slice(i + 1)) if (apart(set[a], set[b]) < 20) close.push(`${mode} ${theme}: ${a} and ${b}`);
        for (const ground of ["--rc-bg", "--rc-panel"]) if (contrast(set[a], set[ground]) < 3) close.push(`${mode}: ${a} on ${ground}`);
      }
    expect(close).toEqual([]);
  });

  it("keeps every trade off the red that means trouble", () => {
    const close: string[] = [];
    for (const { mode, set } of PALETTES.filter((entry) => entry.theme === "blue"))
      for (const n of [1, 2, 3, 4, 5, 6])
        if (apart(set[`--rc-trade-${n}`], set["--rc-err-solid"]) < 20) close.push(`${mode}: --rc-trade-${n}`);
    expect(close).toEqual([]);
  });
});

describe("a focused control is visibly focused", () => {
  it("draws one outline for everything, 3 to 1 on every ground", () => {
    const rule = tokens.nodes.find((node): node is Rule => node.type === "rule" && node.selector === `${ROOT} :focus-visible`);
    const outline = rule?.nodes.find((node) => node.type === "decl" && node.prop === "outline");
    expect(outline?.toString()).toMatch(/outline: [2-9]px solid var\(--rc-accent-line\)/);
    expect(
      failing(() => ["--rc-bg", "--rc-panel", "--rc-card", "--rc-field"].map((ground): [string, string] => ["--rc-accent-line", ground]), 3)
    ).toEqual([]);
  });

  it("takes that outline away only where another sign of focus is drawn in its place", () => {
    const bare: string[] = [];
    for (const { name, root } of sheets)
      root.walkRules(/:focus/, (rule) => {
        if (rule.selector.includes(":not(:hover, :focus-visible)")) return;
        const decls = rule.nodes.filter((node) => node.type === "decl");
        if (!decls.some((decl) => decl.prop === "outline" && /^(none|0)$/.test(decl.value))) return;
        if (
          !decls.some(
            (decl) => /^(border|border-color|box-shadow|background|background-color)$/.test(decl.prop) && !/^(none|0)$/.test(decl.value)
          )
        )
          bare.push(`${name}: ${rule.selector}`);
      });
    // a window takes the focus itself as it opens, to be read out. The search windows: the field IS the window's first row, and the caret is in it from the moment it opens
    expect(
      bare.filter((where) => !/\.cmdk-input|\.bfnt-search|\.hs-search|\.rc-ask|\.rc-window, \.rc-more, \.rc-drawer\)/.test(where))
    ).toEqual([]);
  });
});

describe("the new look's movements", () => {
  it("takes every timing and every curve from a name, so no number is written by hand", () => {
    const literal: string[] = [];
    for (const { name, root } of sheets)
      root.walkDecls(/^(transition|animation)(-duration|-delay|-timing-function)?$/, (decl) => {
        if (/(?<![\w.-])(?!0m?s\b|1ms\b)(?:\d*\.)?\d+m?s\b|cubic-bezier\(/.test(decl.value))
          literal.push(`${name}: ${(decl.parent as Rule).selector} ${decl.value}`);
      });
    expect(literal).toEqual([]);
  });

  it("has a name for every movement, and every movement it names exists", () => {
    const frames = new Set<string>();
    for (const { root } of sheets) root.walkAtRules(/keyframes$/, (rule) => void frames.add(rule.params));
    const missing: string[] = [];
    for (const { name, root } of sheets)
      root.walkDecls(/^animation(-name)?$/, (decl) => {
        for (const used of decl.value.match(/\brc-[a-z-]+/g) ?? [])
          if (!decl.value.includes(`--${used}`) && !frames.has(used)) missing.push(`${name}: ${used}`);
      });
    expect(frames.size).toBeGreaterThan(8);
    expect(missing).toEqual([]);
  });

  it("stops everything for somebody who asked for less motion", () => {
    const stops: Rule[] = [];
    for (const { root } of sheets)
      root.walkAtRules("media", (media: AtRule) => {
        if (/prefers-reduced-motion:\s*reduce/.test(media.params)) media.walkRules((rule) => void stops.push(rule));
      });
    const all = stops.find((rule) => [`${ROOT} *`, `${ROOT} *::before`, `${ROOT} *::after`].every((part) => rule.selectors.includes(part)));
    const said = Object.fromEntries(
      (all?.nodes ?? []).flatMap((node) => (node.type === "decl" ? [[node.prop, `${node.value}${node.important ? " !" : ""}`]] : []))
    );
    expect(said).toEqual({
      "animation-duration": "1ms !",
      "animation-delay": "0s !",
      "animation-iteration-count": "1 !",
      "transition-duration": "1ms !",
      "transition-delay": "0s !"
    });
    // and nothing in the new sheets outranks it
    const louder: string[] = [];
    for (const { name, root } of sheets)
      root.walkDecls(/^(transition|animation)/, (decl) => {
        if (decl.important && decl.value !== "none" && !stops.includes(decl.parent as Rule))
          louder.push(`${name}: ${(decl.parent as Rule).selector}`);
      });
    expect(louder).toEqual([]);
  });

  describe("the ones a script plays", () => {
    afterEach(() => vi.unstubAllGlobals());
    const ask = (less: boolean) =>
      vi.stubGlobal("matchMedia", (query: string) => ({ matches: less && query.includes("reduce") }) as MediaQueryList);

    it("plays them, and plays none of them with less motion", () => {
      const el = document.createElement("div");
      const animate = vi.fn(() => ({}) as Animation);
      Object.assign(el, { animate });
      ask(false);
      expect(still()).toBe(false);
      expect(play(el, [{ opacity: 0 }], { duration: 100 })).not.toBeNull();
      ask(true);
      expect(still()).toBe(true);
      expect(play(el, [{ opacity: 0 }], { duration: 100 })).toBeNull();
      expect(animate).toHaveBeenCalledTimes(1);
    });

    it("starts every scripted movement through that one door", () => {
      const doors: string[] = [];
      for (const name of readdirSync(LOOK, { recursive: true }).filter((file) => /\.tsx?$/.test(file) && file !== "motion.ts"))
        for (const line of readFileSync(join(LOOK, name), "utf8").split("\n"))
          if (/\.animate\(/.test(line)) doors.push(`${name}: ${line.trim()}`);
      expect(doors).toEqual([]);
    });
  });
});
