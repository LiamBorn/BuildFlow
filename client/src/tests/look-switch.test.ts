/**
 * The new look's switch and its layers (client/look-layers.ts, look/switch.ts): off changes nothing, and on it never reaches
 * the front page. A browser decides the pixels; these are the rules the pixels rest on.
 */
import fs from "node:fs";
import path from "node:path";
import postcss from "postcss";
import { afterEach, describe, expect, it, vi } from "vitest";
import { floorText, wrapSheet } from "../../look-layers";

const src = path.resolve(__dirname, "..");
const lookSheets = fs.readdirSync(path.join(src, "look")).filter((name) => name.endsWith(".css"));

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
    const tokens = fs.readFileSync(path.join(src, "look/tokens.css"), "utf8");
    expect(tokens).toMatch(/html\[data-look="recastable"\] \{[^}]*--rc-least: 12px/);
  });

  it("leaves no old sheet with a size the floor missed", () => {
    const left: string[] = [];
    const walk = (dir: string) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const file = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          if (entry.name !== "look") walk(file);
        } else if (entry.name.endsWith(".css")) {
          postcss.parse(floorText(fs.readFileSync(file, "utf8"))).walkDecls(/^font(-size)?$/, (decl) => {
            const size = /(?<![\d.\w-])((?:\d|1[01])(?:\.\d+)?)px/.exec(decl.value.split("/")[0])?.[1];
            if (size && Number(size) > 0 && !decl.value.includes("--rc-least")) left.push(`${entry.name}: ${decl.value}`);
          });
        }
      }
    };
    walk(src);
    expect(left).toEqual([]);
  });

  it("scopes every new rule to the look, so with it off none of them applies", () => {
    expect(lookSheets.length).toBeGreaterThan(4);
    const loose: string[] = [];
    for (const name of lookSheets)
      postcss.parse(fs.readFileSync(path.join(src, "look", name), "utf8")).walkRules((rule) => {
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
      postcss.parse(fs.readFileSync(path.join(src, "look", name), "utf8")).walkDecls(/^font(-size)?$/, (decl) => {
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

  it("is off until this browser asks for it", async () => {
    vi.stubEnv("VITE_LOOK", "");
    vi.resetModules();
    const { lookOn } = await import("../look/switch");
    expect(lookOn()).toBe(false);
    window.localStorage.setItem("buildflow.look", "recastable");
    vi.resetModules();
    expect((await import("../look/switch")).lookOn()).toBe(true);
    vi.unstubAllEnvs();
  });
});
