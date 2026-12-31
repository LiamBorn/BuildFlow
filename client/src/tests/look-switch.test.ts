/**
 * The new look's switch and its layers (client/look-layers.ts, look/switch.ts): on for everyone, off changes nothing, and on
 * it never reaches the front page. A browser decides the pixels; these are the rules the pixels rest on.
 */
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import postcss from "postcss";
import { afterEach, describe, expect, it, vi } from "vitest";
import { floorText, readBody, wrapSheet } from "../../look-layers";

const SRC = join(dirname(fileURLToPath(import.meta.url)), "..");
const sheets = readdirSync(SRC, { recursive: true }).filter((rel) => rel.endsWith(".css"));
const isLook = (rel: string) => /^look[\\/]/.test(rel);
const lookSheets = sheets.filter(isLook);
const read = (rel: string) => readFileSync(join(SRC, rel), "utf8");

describe("the layers the program is built with", () => {
  it("puts an old sheet in the legacy layer, whole, and leaves the new ones above it", () => {
    const old = wrapSheet('@import "x.css";\n.a { color: red; }', false);
    expect(old.indexOf("@import")).toBeLessThan(old.indexOf("@layer"));
    expect(old).toContain("@layer look-over, legacy;");
    expect(old).toMatch(/@layer legacy \{\s*\.a \{ color: red; \}\s*\}/);
    expect(wrapSheet(".a { color: red; }", true)).toBe("@layer look-over, legacy;\n.a { color: red; }");
  });

  it("gives text under 12 px a floor that is nothing until the look sets it, and touches no other size", () => {
    expect(floorText(".a { font-size: 10.5px; }")).toBe(".a { font-size: max(10.5px, var(--rc-least, 0px)); }");
    expect(floorText(".a { font: 600 11px/16px Inter; }")).toBe(".a { font: 600 max(11px, var(--rc-least, 0px))/16px Inter; }");
    for (const same of [".a { font-size: 12px; }", ".a { font-size: 0.5em; }", ".a { padding: 9px; }", ".a { font: 600 14px/11px Inter; }"])
      expect(floorText(same)).toBe(same);
    const tokens = read(join("look", "tokens.css"));
    expect(tokens).toMatch(/html\[data-look="recastable"\] \{[^}]*--rc-least: 12px/);
  });

  it("leaves no old sheet with a size the floor missed", () => {
    const left: string[] = [];
    for (const rel of sheets.filter((name) => !isLook(name)))
      postcss.parse(floorText(read(rel))).walkDecls(/^font(-size)?$/, (decl) => {
        const size = /(?<![\d.\w-])((?:\d|1[01])(?:\.\d+)?)px/.exec(decl.value.split("/")[0])?.[1];
        if (size && Number(size) > 0 && !decl.value.includes("--rc-least")) left.push(`${rel}: ${decl.value}`);
      });
    expect(left).toEqual([]);
  });

  it("reaches the dialogs through the body's own marks, so no change sends the browser through every element", () => {
    expect(
      readBody('body:has(.app-shell.hs-shell.bf-shell) .pdx, body:has(.app-shell.hs-shell.bf-shell[data-bf-mode="dark"]) .bfsel {}')
    ).toBe('body:is(.shell-on.shell-on.shell-on) .pdx, body:is(.shell-on.shell-on.shell-on[data-on-mode="dark"]) .bfsel {}');
    const set = '[data-bf-mode="light"]:is([data-bf-colors="default"], :not([data-bf-colors]))';
    expect(readBody(`body:has(.app-shell.hs-shell.bf-shell${set}) .pdx {}`)).toBe(
      `body:is(.shell-on.shell-on.shell-on${set.replaceAll("data-bf-", "data-on-")}) .pdx {}`
    );
    for (const same of ["body:has(.pdx-dialog) .a {}", ".app-shell.hs-shell.bf-shell:has(.b) {}"]) expect(readBody(same)).toBe(same);
    const left = sheets.filter((name) => /body:has\(\s*\.app-shell/.test(readBody(read(name))));
    expect(left).toEqual([]);
  });

  it("scopes every new rule to the look, so with it off none of them applies", () => {
    expect(lookSheets.length).toBeGreaterThan(4);
    const loose: string[] = [];
    for (const name of lookSheets)
      postcss.parse(read(name)).walkRules((rule) => {
        const parent = rule.parent;
        if (parent?.type === "atrule" && /keyframes$/.test((parent as postcss.AtRule).name)) return;
        for (const selector of rule.selectors)
          if (!selector.trim().startsWith('html[data-look="recastable"]')) loose.push(`${name}: ${selector}`);
      });
    expect(loose).toEqual([]);
  });

  it("writes nothing under 12 px in the new sheets either", () => {
    const small: string[] = [];
    for (const name of lookSheets)
      postcss.parse(read(name)).walkDecls(/^font(-size)?$/, (decl) => {
        const size = /(?<![\d.\w-])([\d.]+)px/.exec(decl.value)?.[1];
        if (size && Number(size) > 0 && Number(size) < 12) small.push(`${name}: ${decl.value}`);
      });
    expect(small).toEqual([]);
  });
});

describe("the switch", () => {
  afterEach(() => {
    window.localStorage.clear();
    delete document.documentElement.dataset.look;
    vi.resetModules();
  });

  const look = async () => {
    vi.resetModules();
    return (await import("../look/switch")).lookOn();
  };

  it("is on for everyone, and one browser can go back to the look before it", async () => {
    vi.stubEnv("VITE_LOOK", "");
    expect(await look()).toBe(true);
    window.localStorage.setItem("buildflow.look", "off");
    expect(await look()).toBe(false);
    window.localStorage.setItem("buildflow.look", "recastable");
    expect(await look()).toBe(true);
    vi.unstubAllEnvs();
  });

  it("still lets a test run ask for the look before it", async () => {
    vi.stubEnv("VITE_LOOK", "off");
    expect(await look()).toBe(false);
    vi.unstubAllEnvs();
  });

  it("comes with the program's own style sheet, last, so the program never opens half dressed", () => {
    const imports = [...read("main.tsx").matchAll(/^import "(.*?)";/gm)].map((one) => one[1]);
    expect(imports.at(-1)).toBe("./look/sheets");
  });
});
