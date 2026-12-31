/**
 * The list of sections at the left of Settings is one column from 768 px up and one sliding row below. The older sheets lay the
 * same list out by width too, at other widths: sideways up to 900 px, in two columns up to 980 px. Whatever of that the look
 * doesn't state itself shines through, and cut "Workspace" and "Admin" off. jsdom applies no CSS, so this reads the sheets.
 */
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import postcss, { type AtRule, type Rule } from "postcss";
import { describe, expect, it } from "vitest";

const SRC = join(dirname(fileURLToPath(import.meta.url)), "..");
const isLook = (name: string) => /^look[\\/]/.test(name);
const names = readdirSync(SRC, { recursive: true }).filter((name) => name.endsWith(".css"));
const read = (some: string[]) => some.map((name) => postcss.parse(readFileSync(join(SRC, name), "utf8")));
const older = read(names.filter((name) => !isLook(name)));
const look = read(names.filter(isLook));

const PARTS = [".settings-page", ".settings-rail", ".settings-account-card", ".settings-nav-groups"];
const COLUMN = [768, 820, 900, 901, 980, 1024, 1440];

/** The width conditions around a rule: does it count at this width, and does it depend on the width at all? */
function widthOf(rule: Rule, width: number) {
  let counts = true;
  let depends = false;
  for (let at = rule.parent; at && at.type !== "root"; at = at.parent as typeof at) {
    if (at.type !== "atrule" || (at as AtRule).name !== "media") continue;
    const { params } = at as AtRule;
    for (const [, edge, px] of params.matchAll(/(min|max)-width:\s*([\d.]+)px/g)) {
      depends = true;
      if (edge === "min" ? width < Number(px) : width > Number(px)) counts = false;
    }
    if (/prefers-|hover|pointer|print/.test(params)) counts = false;
  }
  return { counts, depends };
}

/** What a set of sheets says about one part at one width, the last word for each property. */
function said(sheets: typeof older, part: string, width: number, onlyByWidth: boolean) {
  const out: Record<string, string> = {};
  for (const root of sheets)
    root.walkRules((rule) => {
      if (!rule.selectors.some((selector) => new RegExp(`(\\${part}|:is\\([^)]*\\${part}\\b[^)]*\\))$`).test(selector.trim()))) return;
      const { counts, depends } = widthOf(rule, width);
      if (!counts || (onlyByWidth && !depends)) return;
      rule.walkDecls((decl) => void (out[decl.prop] = decl.value));
    });
  return out;
}

/** The property itself, or a shorthand that sets it as well. */
const statedBy: Record<string, string[]> = {
  "flex-direction": ["flex-flow"],
  "flex-wrap": ["flex-flow"],
  "overflow-x": ["overflow"],
  "padding-right": ["padding"],
  "border-right": ["border"],
  "border-bottom": ["border"]
};

describe("the list of sections in Settings", () => {
  it("lets nothing of the older sheets' narrow layouts through while it is a column", () => {
    const through = new Set<string>();
    for (const width of COLUMN)
      for (const part of PARTS) {
        const own = said(look, part, width, false);
        for (const prop of Object.keys(said(older, part, width, true)))
          if (![prop, ...(statedBy[prop] ?? [])].some((name) => name in own)) through.add(`${width} px: ${part} ${prop}`);
      }
    expect([...through]).toEqual([]);
  });

  it("is a column from 768 px up, and a row that slides below", () => {
    for (const width of COLUMN) {
      expect(said(look, ".settings-rail", width, false)["flex-flow"], `${width} px`).toBe("column nowrap");
      expect(said(look, ".settings-nav-groups", width, false)["grid-auto-flow"], `${width} px`).toBe("row");
    }
    for (const width of [390, 700, 767]) {
      expect(said(look, ".settings-nav-groups", width, false)).toMatchObject({ display: "flex", "flex-flow": "row nowrap" });
      expect(said(look, ".settings-rail", width, false)["flex-flow"], `${width} px`).toBeUndefined();
    }
  });

  it("blurs nothing into the window's corners, and still frames the lit row's ground", () => {
    for (const width of [390, ...COLUMN])
      expect(said(look, ".settings-rail", width, false), `${width} px`).toMatchObject({
        "backdrop-filter": "none",
        position: "relative",
        isolation: "isolate"
      });
  });
});
