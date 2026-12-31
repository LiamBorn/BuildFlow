// Follows every link and presses every button on every public page, the way a visitor would, and says what leads nowhere.
//   node docs/plans/launch/tools/honest-site/links.mjs [width] [hash,hash…]      width: 1440 when left out; under 768 it is a phone
// Needs the program running through docs/plans/recastable-look/tools/serve.mjs with VITE_LANDING_PAGE=on, its API, Chrome,
// and Playwright from PLAYWRIGHT_FROM. BASE is the page's address. Not part of BuildFlow.
//
// On each page: does it show (a title, a heading, a way on), is every picture there, does it scroll sideways, does a link go to a
// page there is, can each link really be pressed (or does something lie over it), and does each button do something.
// Links that leave the site are listed, not opened. Forms are left alone: the tests fill those in.
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const HERE = import.meta.dirname;
const BASE = process.env.BASE ?? "http://127.0.0.1:5200";
const width = Number(process.argv[2] ?? 1440);
const phone = width < 768;
const { chromium } = createRequire(process.env.PLAYWRIGHT_FROM ?? join(HERE, "package.json"))(process.env.PLAYWRIGHT ?? "playwright-core");

const app = readFileSync(join(HERE, "../../../../../client/src/App.tsx"), "utf8");
const table = app.slice(app.indexOf("const welcomeRoutes"), app.indexOf("\n};", app.indexOf("const welcomeRoutes")));
const routes = [...table.matchAll(/"(#[^"]+)":/g)].map((m) => m[1]);
/** These belong to signing up; they are a form each, and the tests go through them. Here they only have to open. */
const FORMS = ["#create-account", "#invite-team", "#business-type", "#additional-products"];
const pages = process.argv[3] ? process.argv[3].split(",").map((h) => (h === "front" ? "" : h)) : ["", ...routes];

const problems = [];
const outside = new Set();
const seen = { pages: 0, links: 0, pressed: 0 };
const say = (where, what) => {
  const line = `${where || "front page"}: ${what}`;
  if (!problems.includes(line)) problems.push(line);
};

/** Runs in the page: numbers everything that can be pressed, and says what it is. */
const collect = () => {
  // what is in a closed menu has no innerText, but it has a name
  const name = (el) =>
    (el.getAttribute("aria-label") || el.innerText || el.textContent || el.querySelector("img")?.alt || "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 70);
  const shown = (el) => {
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && el.checkVisibility({ opacityProperty: true, visibilityProperty: true });
  };
  return [...document.querySelectorAll("a[href], button, summary")].map((el, n) => {
    el.dataset.lk = n;
    return {
      n,
      kind: el.tagName.toLowerCase(),
      name: name(el),
      href: el.getAttribute("href"),
      shown: shown(el),
      off: el.disabled || el.type === "submit",
      // it is chosen already, or it leads to the page it stands on: there is nothing left for it to do
      done:
        /true/.test(["aria-pressed", "aria-selected", "aria-current"].map((a) => el.getAttribute(a)).join()) ||
        (!location.hash && el.getAttribute("href") === "/"),
      place: el.closest("footer, [aria-label='Footer']")
        ? "footer"
        : el.closest("header, [aria-label='Main navigation'], .welcome-nav")
          ? "bar"
          : "page"
    };
  });
};
/** Runs in the page: brings a thing to the middle and asks what lies there. "" when it is the thing itself. */
const over = async ([n, stay]) => {
  const el = document.querySelector(`[data-lk="${n}"]`);
  if (!el) return "it is gone";
  document.activeElement?.blur();
  const outside = () => {
    const r = el.getBoundingClientRect();
    return r.bottom <= 0 || r.top >= innerHeight || r.right <= 0 || r.left >= innerWidth;
  };
  // in an open menu nothing may be moved that is in the window already (`stay`)
  if (!stay || outside()) el.scrollIntoView({ block: "center", behavior: "instant" });
  // the product pages' own bar takes the place of the site's bar further down
  if (!stay && el.closest("header, .welcome-nav, [data-drawer-nav]")) scrollTo({ top: 0, behavior: "instant" });
  // "Skip to content" waits outside the window until the keyboard reaches it
  if (outside()) {
    el.focus({ focusVisible: true });
    await new Promise((ok) => setTimeout(ok, 300));
  }
  await new Promise((ok) => setTimeout(ok, 60));
  // a link that wraps onto two lines has a hole in its middle; any of its lines will do
  let last = "";
  for (const r of el.getClientRects()) {
    if (r.width < 2 || r.height < 2) continue;
    const x = r.left + r.width / 2,
      y = r.top + r.height / 2;
    const at = document.elementFromPoint(x, y);
    if (at && (el.contains(at) || (at.contains(el) && at.tagName === "A"))) return "";
    last = at
      ? `${at.tagName.toLowerCase()}.${String(at.className?.baseVal ?? at.className).split(" ")[0]} lies over it`
      : `it is outside the window (${Math.round(x)}, ${Math.round(y)})`;
  }
  return last || "it has no size";
};
/** Runs in the page: anything a press can change. */
const state = () =>
  JSON.stringify([
    location.hash,
    document.title,
    Math.round(scrollY / 40),
    document.querySelectorAll("[role=dialog], dialog[open], .main-panel").length,
    document.querySelectorAll(
      "[aria-expanded=true], [aria-pressed=true], [aria-selected=true], [aria-current=true], details[open], .is-active, .is-open"
    ).length,
    [
      ...document.querySelectorAll(
        "[aria-expanded=true], [aria-pressed=true], [aria-selected=true], [aria-current=true], details[open], .is-active, .is-open"
      )
    ]
      .map((e) => `${e.getAttribute("aria-label") ?? e.id} ${e.outerHTML.length}`)
      .join(),
    document.body.innerText.length,
    [...document.querySelectorAll("video")].map((v) => v.paused).join(),
    /^(MAIN|INPUT|TEXTAREA)$/.test(document.activeElement?.tagName) && document.activeElement.id
  ]);

async function visitor(browser) {
  const ctx = await browser.newContext({
    viewport: { width, height: phone ? 844 : 900 },
    isMobile: phone,
    hasTouch: phone,
    reducedMotion: "reduce"
  });
  const page = await ctx.newPage();
  page.setDefaultTimeout(8000);
  let where = "";
  page.on("pageerror", (e) => say(where, `script error: ${String(e).slice(0, 160)}`));
  page.on("console", (m) => {
    // a visitor who isn't signed in: the program asks who they are, and hears "nobody"
    if (m.type() === "error" && !/status of (401|429)/.test(m.text())) say(where, `script error: ${m.text().slice(0, 160)}`);
  });
  const ready = () =>
    page.waitForFunction(() => document.querySelector("h1, h2") && document.body.innerText.length > 120, null, { timeout: 15000 });
  /** Opens a page: from scratch, or (`fresh` false) the way a link does it, if another page is open. That is new too, and much faster. */
  const open = async (hash, fresh = true) => {
    where = hash;
    if (!fresh && (await page.evaluate(() => location.hash)) !== hash) {
      await page.evaluate((to) => {
        location.hash = to;
        scrollTo({ top: 0, behavior: "instant" });
      }, hash);
      await page.waitForTimeout(60);
      await ready();
      return;
    }
    await page.goto("about:blank");
    await page.goto(`${BASE}/${hash}`);
    await ready();
    await page.waitForTimeout(250);
  };
  return { page, open, close: () => ctx.close() };
}

const pressed = new Set(); // the bar and the footer are the same everywhere: each of their buttons once
async function walk(v, hash) {
  const { page, open } = v;
  await open(hash);
  seen.pages++;
  const first = await page.evaluate(() => ({
    title: document.title,
    h1: document.querySelectorAll("h1").length,
    wide: document.documentElement.scrollWidth - innerWidth
  }));
  if (!first.title.includes("BuildFlow")) say(hash, `its title is "${first.title}"`);
  if (first.h1 !== 1) say(hash, `${first.h1} main headings`);
  if (first.wide > 0) say(hash, `scrolls ${first.wide} px sideways`);
  if (FORMS.includes(hash)) return;

  // to the bottom, so that what waits until it is reached is there
  await page.evaluate(async () => {
    for (let y = 0; y < document.documentElement.scrollHeight; y += 700) {
      scrollTo({ top: y, behavior: "instant" });
      await new Promise((ok) => setTimeout(ok, 40));
    }
  });
  await page.waitForTimeout(300);
  for (const src of await page.evaluate(() =>
    [...document.images].filter((i) => i.complete && !i.naturalWidth && i.currentSrc).map((i) => i.currentSrc)
  ))
    say(hash, `picture missing: ${src}`);

  const all = await page.evaluate(collect);
  for (const it of all.filter((i) => i.kind === "a")) {
    seen.links++;
    if (!it.name) say(hash, `a link without a name (${it.href})`);
    if (/^(https?:|mailto:|tel:)/.test(it.href)) outside.add(it.href);
    else if (it.href.startsWith("#") && it.href.length > 1) {
      const known = routes.includes(it.href) || (await page.evaluate((id) => Boolean(document.getElementById(id)), it.href.slice(1)));
      if (!known) say(hash, `"${it.name}" goes to ${it.href}, which there isn't`);
    } else if (it.href !== "/" && it.href !== "#") say(hash, `"${it.name}" goes to ${it.href}`);
  }
  // can everything that shows really be pressed?
  for (const it of all.filter((i) => i.shown && !i.off)) {
    const what = await page.evaluate(over, [it.n]);
    if (what) say(hash, `"${it.name}" (${it.place}) can't be pressed: ${what}`);
  }
  // and does it do something?
  const todo = all.filter(
    (i) => i.shown && !i.off && !(i.place !== "page" && pressed.has(`${hash ? "sub" : "front"} ${i.place} ${i.name}`))
  );
  for (const it of todo) {
    if (it.kind === "a" && !it.href.startsWith("#") && it.href !== "/") continue;
    if (it.place !== "page") pressed.add(`${hash ? "sub" : "front"} ${it.place} ${it.name}`);
    await open(hash, false);
    let now = (await page.evaluate(collect))[it.n];
    if (now?.name !== it.name) {
      await open(hash); // the page doesn't look the way it did: from scratch
      now = (await page.evaluate(collect))[it.n];
    }
    if (now?.name !== it.name || !now.shown) {
      // it only shows further down, or after a moment
      await page.evaluate(() => scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" }));
      await page.waitForTimeout(500);
      await page.evaluate(collect);
    }
    if (await page.evaluate(over, [it.n])) {
      await page.evaluate(() => scrollTo({ top: document.documentElement.scrollHeight / 2, behavior: "instant" })); // that bar is only there further down
      await page.waitForTimeout(500);
    }
    const before = await page.evaluate(state);
    await page
      .locator(`[data-lk="${it.n}"]`)
      .click({ timeout: 10000 })
      .catch((e) => say(hash, `"${it.name}" can't be clicked: ${String(e).split("\n")[0].slice(0, 90)}`));
    seen.pressed++;
    let after = before;
    for (let i = 0; i < 12 && after === before; i++) {
      await page.waitForTimeout(100);
      after = await page.evaluate(state).catch(() => before);
    }
    const here = (await page.evaluate(() => location.hash)) || "";
    // a link to the page it stands on goes to its top, which is where this one may already be
    if (after === before && !it.done && it.href !== hash && !(it.kind === "a" && here === it.href))
      say(hash, `"${it.name}" (${it.kind}, ${it.place}) does nothing`);
    if (here !== hash) {
      await page.waitForTimeout(300);
      const there = await page.evaluate(() => ({
        text: document.body.innerText.trim().length,
        on: document.querySelectorAll("a[href], button").length
      }));
      if (there.text < 120 || there.on < 2) say(hash, `"${it.name}" leads to ${here}, a dead end`);
      if (it.kind === "a" && it.href.startsWith("#") && here !== it.href)
        say(hash, `"${it.name}" says ${it.href} and lands on ${here || "the front page"}`);
    }
  }
}

/** The menus: open each part of the bar, and check that what is in it can be pressed. */
async function menus(v, hash) {
  const { page, open } = v;
  await open(hash);
  const burger = page.getByRole("button", { name: "Open menu" }).first();
  const small = await burger.isVisible();
  if (small) await burger.click();
  await page.waitForTimeout(500);
  // by what each one opens: its words may be drawn letter by letter
  const heads = await page.evaluate(() =>
    [...document.querySelectorAll("[aria-expanded][aria-controls]")]
      .filter((e) => e.checkVisibility() && e.getBoundingClientRect().height && e.closest("nav, header, [role=dialog]"))
      .filter((e) => !/^(open|close) menu$/i.test(e.getAttribute("aria-label") ?? ""))
      .map((e) => e.getAttribute("aria-controls"))
  );
  if (!heads.length) say(hash, "no menu found");
  for (const head of heads) {
    await open(hash);
    if (small) await burger.click();
    await page.waitForTimeout(500);
    await page.locator(`[aria-controls="${head}"]:visible`).first().click();
    await page.waitForTimeout(700);
    const items = (await page.evaluate(collect)).filter((i) => i.kind === "a" || i.kind === "button");
    const inside = await page.evaluate(
      (id) => [...document.getElementById(id).querySelectorAll("a, button")].map((e) => Number(e.dataset.lk)),
      head
    );
    for (const it of items.filter((i) => inside.includes(i.n) && i.shown)) {
      seen.links++;
      const what = await page.evaluate(over, [it.n, true]);
      if (what) say(hash, `menu ${head}, "${it.name}": ${what}`);
      if (it.href?.startsWith("#") && !routes.includes(it.href))
        say(hash, `menu ${head}, "${it.name}" goes to ${it.href}, which there isn't`);
    }
    if (!inside.length) say(hash, `menu ${head} is empty`);
  }
}

const browser = await chromium.launch({ channel: "chrome", headless: true });
const list = [...pages];
const worker = async () => {
  const v = await visitor(browser);
  for (let hash = list.shift(); hash !== undefined; hash = list.shift()) {
    try {
      await walk(v, hash);
      if (hash === "" || hash === "#about") await menus(v, hash);
    } catch (e) {
      say(hash, `stopped: ${String(e).split("\n")[0].slice(0, 200)}`);
    }
  }
  await v.close();
};
await Promise.all([worker(), worker(), worker()]);
await browser.close();
console.log(`${width} px: ${seen.pages} addresses opened, ${seen.links} links checked, ${seen.pressed} pressed`);
console.log(`leave the site: ${[...outside].join(" ") || "none"}`);
console.log(
  problems.length ? `${problems.length} problems\n${problems.join("\n")}` : "no dead end, no script error, nothing that can't be pressed"
);
process.exit(problems.length ? 1 : 0);
