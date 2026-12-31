/**
 * The marketing router and the code that navigates, kept in agreement.
 *
 * These are two lists of the same hashes, written in different places by different people.
 * Navigation keeps its copy in `showWelcomeSubpage("view", "#hash")` calls, in `productPlanHashes`,
 * and in the files of ../landing: the menus, the footer, the page lists, the help topics. The router
 * keeps its copy in `welcomeRoutes`. Nothing connected them, and on 2026-09-16 one side was emptied
 * while the other was left alone.
 *
 * What that cost: `showWelcomeSubpage` navigates with `history.pushState`, which does not fire
 * `hashchange`, so the pages kept rendering when clicked while their URLs stopped resolving.
 * 42 of the 54 views were reachable but not linkable -- share, bookmark or reload any of them
 * and you landed on the hero with the original URL still in the address bar. Nothing failed.
 * No test, no type and no console message reported it, because both halves were individually
 * valid; only the relationship between them was broken. Restored 2026-09-23.
 *
 * So this reads both halves out of the source and compares them. It is crude, but the alternative --
 * deriving `welcomeRoutes` from the navigation tables at runtime -- would make the router depend on
 * every list of links for a lookup that should be legible on its own.
 *
 * Before the launch (2026-12-31) the pages for things the program doesn't do came out, and most links
 * moved into ../landing, where an entry carries only its address. Those are checked for being routed.
 */
import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { automationConfigs } from "../landing/warningPages";
import { HELP_TOPICS, helpHash } from "../landing/helpTopics";
import { MAC_PAGE_SHOWN } from "../landing/cta";

const src = join(dirname(fileURLToPath(import.meta.url)), "..");
const source = readFileSync(join(src, "App.tsx"), "utf8");
const landing = readdirSync(join(src, "landing"), { recursive: true })
  .filter((name) => /\.tsx?$/.test(name) && !/\.test\./.test(name))
  .map((name) => ({ name, text: readFileSync(join(src, "landing", name), "utf8") }));

/** The router's table, as written. A page behind a switch counts as the page it shows today. */
function routerTable(): Record<string, string> {
  const start = source.indexOf("const welcomeRoutes: Record<string, WelcomeView> = {");
  const end = source.indexOf("\n};", start);
  const body = source.slice(start, end);
  const table: Record<string, string> = {};
  for (const m of body.matchAll(/"(#[^"]+)":\s*(?:[A-Z_]+ \? "\w+" : )?"(\w+)"/g)) table[m[1]] = m[2];
  return table;
}

/** Every (hash, view) pair that App.tsx writes down together. */
function navigationPairs(): { hash: string; view: string; from: string }[] {
  const pairs: { hash: string; view: string; from: string }[] = [];
  for (const m of source.matchAll(/showWelcomeSubpage\("(\w+)",\s*"(#[^"]+)"/g)) {
    pairs.push({ hash: m[2], view: m[1], from: "showWelcomeSubpage" });
  }
  // the plan pages keep hash and view in two tables, joined on the plan id
  const hashes = Object.fromEntries([...source.matchAll(/(\w+):\s*"(#[a-z-]+-plan)"/g)].map((m) => [m[1], m[2]]));
  const views = Object.fromEntries([...source.matchAll(/(\w+):\s*"(\w+Plan)"/g)].map((m) => [m[1], m[2]]));
  for (const [id, hash] of Object.entries(hashes)) {
    if (views[id]) pairs.push({ hash, view: views[id], from: "productPlanHashes" });
  }
  for (const [view, page] of Object.entries(automationConfigs)) pairs.push({ hash: `#${page.id}`, view, from: "automationConfigs" });
  for (const topic of HELP_TOPICS) pairs.push({ hash: helpHash(topic.id), view: "helpCenter", from: "helpTopics" });
  return pairs;
}

/** Every address the public pages link to: the ones above, and each "#…" written in ../landing or handed to a link. */
function linkedHashes(): { hash: string; from: string }[] {
  const found = navigationPairs().map(({ hash, from }) => ({ hash, from }));
  for (const m of source.matchAll(/(?:openWelcomeHash|onOpenHash)\("(#[^"]+)"/g)) found.push({ hash: m[1], from: "App.tsx" });
  for (const { name, text } of landing)
    for (const m of text.matchAll(/"(#[a-z][a-zA-Z/-]*)"/g)) {
      if (/^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/.test(m[1])) continue; // a colour
      if (m[1] === "#lp-main") continue; // the front page's own "Skip to content"
      if (m[1] === "#mac" && !MAC_PAGE_SHOWN) continue; // written down, but not drawn while the Mac app is out of the launch
      found.push({ hash: m[1], from: name });
    }
  return found;
}

const table = routerTable();
const pairs = navigationPairs();
const linked = linkedHashes();

/**
 * Pages that came out; a link to one of them that is still out there must land. The AI pages went on
 * 2026-12-28. The others went on 2026-12-31: the program doesn't do what they sold, or what they showed
 * was made up.
 */
const RETIRED = [
  "#ai-overview",
  "#schedule-ai",
  "#buildflow-ai",
  "#map-field-ops",
  "#solutions-map-field-ops",
  "#tonnage-tracking",
  "#route-optimization",
  "#schedule-suggestions",
  "#crew-suggestions",
  "#customers",
  "#customer-reviews",
  "#careers",
  "#apply",
  "#partners",
  ...(MAC_PAGE_SHOWN ? [] : ["#mac"])
];

describe("every page the public pages link to is also reachable by its URL", () => {
  it("reads both halves", () => {
    // If either extraction silently stops matching, everything below passes on nothing.
    expect(Object.keys(table).length, "welcomeRoutes entries").toBeGreaterThan(40);
    expect(pairs.length, "navigation pairs written down").toBeGreaterThan(15);
    expect(new Set(linked.map((l) => l.hash)).size, "different addresses linked to").toBeGreaterThan(30);
  });

  it("routes every hash that a link uses", () => {
    const unrouted = linked.filter((l) => !table[l.hash]);
    expect(
      [...new Set(unrouted.map((l) => `${l.hash} (from ${l.from})`))],
      "navigable but not linkable: reachable by clicking, and the hero on reload"
    ).toEqual([]);
  });

  it("still lands an address that was retired, on a page that is linked to elsewhere", () => {
    const offered = new Set(linked.filter((l) => !RETIRED.includes(l.hash)).map((l) => table[l.hash]));
    for (const hash of RETIRED) {
      expect(table[hash], `${hash} should not fall back to the hero`).toBeDefined();
      expect(offered, `${hash} -> ${table[hash]}`).toContain(table[hash]);
      expect(
        linked.filter((l) => l.hash === hash).map((l) => l.from),
        `${hash} is retired: nothing should link to it`
      ).toEqual([]);
    }
  });

  it("sends each hash to the same view navigation sends it to", () => {
    const disagree = pairs
      .filter((p) => table[p.hash] && table[p.hash] !== p.view)
      .map((p) => `${p.hash}: router says "${table[p.hash]}", ${p.from} says "${p.view}"`);
    expect([...new Set(disagree)], "the two halves disagree").toEqual([]);
  });

  /**
   * The emailed links carry a token after a "?" inside the hash, so the router matches
   * them by prefix and they are deliberately absent from the table. If one is ever added to it,
   * the exact match would shadow the prefix branch and every emailed link would break.
   */
  it("leaves the token-carrying routes to the prefix branch", () => {
    for (const hash of ["#reset-password", "#verify-email", "#accept-invite", "#lost-phone"]) {
      expect(table[hash], `${hash} must stay out of the table`).toBeUndefined();
      expect(source, `${hash} must be matched by prefix`).toContain(`hash.startsWith("${hash}")`);
    }
  });
});

/** The title table, as written. */
function titleTable(): Record<string, string> {
  const start = source.indexOf("const welcomeTitles: Partial<Record<WelcomeView, string>> = {");
  const body = source.slice(start, source.indexOf("\n};", start));
  const out: Record<string, string> = {};
  for (const m of body.matchAll(/^\s{2}(\w+):\s*"([^"]+)"/gm)) out[m[1]] = m[2];
  return out;
}

describe("every linkable page says which page it is", () => {
  const titles = titleTable();
  /**
   * The private onboarding steps keep the generic site title on purpose: nobody links to them,
   * and several take their heading from the workspace name, so a title would read oddly.
   */
  const PRIVATE_STEPS = new Set(["createAccount", "inviteTeam", "businessType", "additionalProducts"]);

  it("reads the title table", () => {
    expect(Object.keys(titles).length, "welcomeTitles entries").toBeGreaterThan(30);
  });

  it("titles every routed view that is not a private step", () => {
    const routed = new Set(Object.values(table));
    const untitled = [...routed].filter((view) => !titles[view] && !PRIVATE_STEPS.has(view));
    expect(untitled, "routed, so linkable, but reports the generic site title in a tab, a bookmark and history").toEqual([]);
  });

  it("gives no two pages the same title", () => {
    // The whole point: before 2026-09-23 all 50 URLs shared one title, so a bookmark or a row
    // of tabs could not tell them apart. Two solutions pages share a heading with a product
    // page, which is why those carry a "Solutions:" prefix.
    const seen = new Map<string, string>();
    const clashes: string[] = [];
    for (const [view, title] of Object.entries(titles)) {
      const first = seen.get(title);
      if (first) clashes.push(`"${title}" is used by both ${first} and ${view}`);
      else seen.set(title, view);
    }
    expect(clashes).toEqual([]);
  });
});
