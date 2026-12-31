// One picture of every section, in Dark and in Light:  node docs/plans/recastable-look/tools/stills.mjs [name,name…]
// Same needs and same settings (WORK, WS, STATE, PLAYWRIGHT_FROM, BASE) as record.mjs. Writes stills/<name>-<mode>.jpg.
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";
import { join } from "node:path";

const HERE = import.meta.dirname,
  OUT = join(HERE, "../stills"),
  BASE = process.env.BASE ?? "http://127.0.0.1:5200",
  AT = Date.parse("2026-12-28T09:12:00");
const { chromium } = createRequire(process.env.PLAYWRIGHT_FROM ?? join(HERE, "package.json"))(process.env.PLAYWRIGHT ?? "playwright-core");
const HUB = {
  dashboard: "home",
  bookmarks: "bookmarks",
  schedule: "schedule",
  month: "schedule",
  kanban: "schedule",
  gantt: "schedule",
  projects: "operations",
  crews: "operations",
  inventory: "resources",
  field: "field",
  delayIQs: "field",
  reports: "reporting",
  timecard: "timecard"
};
const go = (page) => async (p) => {
  const hub = page.locator(`.hs-rail-slot[data-hub="${HUB[p]}"]`);
  await hub.hover();
  await page.waitForTimeout(250);
  const item = page.locator(`.hs-flyout [data-tutorial-id="nav-${p}"]`);
  if (await item.count()) await item.click();
  else await hub.locator("button").first().click();
  await page.mouse.move(900, 24);
};
const more = async (page, label) => {
  await page.locator(".rc-tabs button").last().click();
  await page.waitForTimeout(400);
  await page
    .locator(".rc-more-row", { hasText: new RegExp("^" + label) })
    .first()
    .click();
};
const down = (page, y) =>
  page.evaluate((to) => {
    document.querySelector(".content-scroll").scrollTop = to;
  }, y);
const setting = (name) => async (page) => {
  await page.click('.hs-rail-btn[aria-label="Settings"]');
  await page.waitForTimeout(500);
  await page.locator(".settings-nav-item", { hasText: name }).first().click();
};
const plain = (p) => [p, async (page) => go(page)(p)];
const mac = Object.fromEntries([
  ["home", async (page) => go(page)("dashboard")],
  [
    "home-panels",
    async (page) => {
      await go(page)("dashboard");
      await page.waitForTimeout(1200);
      await down(page, 960);
    }
  ],
  ...[
    "bookmarks",
    "schedule",
    "month",
    "kanban",
    "gantt",
    "projects",
    "crews",
    "inventory",
    "field",
    "delayIQs",
    "reports",
    "timecard"
  ].map(plain),
  [
    "job",
    async (page) => {
      await go(page)("month");
      await page.waitForTimeout(500);
      await go(page)("kanban");
      await page.waitForTimeout(900);
      await page.locator(".sched-kan-card").nth(3).click();
    }
  ],
  [
    "new-project",
    async (page) => {
      await go(page)("projects");
      await page.getByRole("button", { name: "Add project" }).click();
    }
  ],
  [
    "notifications",
    async (page) => {
      await go(page)("dashboard");
      await page.waitForTimeout(900);
      await page.click(".notification-center > .icon-button");
    }
  ],
  [
    "search",
    async (page) => {
      await go(page)("dashboard");
      await page.waitForTimeout(900);
      await page.keyboard.press("Meta+k");
    }
  ],
  [
    "drawer",
    async (page) => {
      await go(page)("kanban");
      await page.waitForTimeout(900);
      await page.click(".rc-top-left");
      await page.waitForTimeout(700);
    }
  ],
  ["settings", setting("Preferences")],
  ["settings-people", setting("People")],
  ["settings-billing", setting("Billing")],
  [
    "account",
    async (page) => {
      await go(page)("inventory");
      await page.waitForTimeout(700);
      await page.click(".reports-user-button");
    }
  ]
]);
const phone = {
  "phone-home": async (page) => more(page, "Dashboard"),
  "phone-kanban": async (page) => {
    await more(page, "Kanban");
    await page.waitForTimeout(700);
    await down(page, 740);
  },
  "phone-projects": async (page) => more(page, "Projects"),
  "phone-more": async (page) => {
    await more(page, "Projects");
    await page.waitForTimeout(900);
    await page.locator(".rc-tabs button").last().click();
  }
};
const mask = () => {
  const swap = (n) => {
    if (/liam santos/i.test(n.nodeValue)) n.nodeValue = n.nodeValue.replace(/liam santos/gi, "Matt Johnson");
  };
  const all = (root) => {
    if (root.nodeType === 3) return swap(root);
    const w = document.createTreeWalker(root, 4);
    while (w.nextNode()) swap(w.currentNode);
  };
  new MutationObserver((l) => {
    for (const m of l) {
      if (m.type === "characterData") swap(m.target);
      for (const n of m.addedNodes) all(n);
    }
  }).observe(document, { childList: true, subtree: true, characterData: true });
};
/** It is 9:12 in the pictures. Only the date moves: a stopped clock would also stop the page changes. */
const morning = (at) => {
  const Real = Date,
    shift = at - Real.now();
  window.Date = class extends Real {
    constructor(...a) {
      if (a.length) super(...a);
      else super(Real.now() + shift);
    }
    static now() {
      return Real.now() + shift;
    }
  };
};
const want = process.argv[2]?.split(",");
mkdirSync(OUT, { recursive: true });
const browser = process.env.WS ? await chromium.connect(process.env.WS) : await chromium.launch({ channel: "chrome", headless: true });

async function round(mode, set, size) {
  const names = Object.keys(set).filter((n) => !want || want.includes(n));
  if (!names.length) return;
  const small = size.width < 768;
  const ctx = await browser.newContext({
    viewport: size,
    deviceScaleFactor: small ? 1.5 : 1,
    isMobile: small,
    hasTouch: small,
    storageState: process.env.STATE
  });
  await ctx.addInitScript(morning, AT);
  await ctx.addInitScript(mask);
  await ctx.addInitScript((m) => {
    localStorage.setItem("buildflow.look", "recastable");
    localStorage.setItem("buildflow.look.mode", m);
  }, mode);
  const page = await ctx.newPage();
  page.setDefaultTimeout(8000);
  await page.route("**/api/bootstrap*", async (r) => {
    const res = await r.fetch(),
      j = await res.json(),
      d = j.data ?? j;
    if (!d.selectedProducts.includes("time-cards")) d.selectedProducts.push("time-cards");
    d.userSettings = {
      ...(d.userSettings ?? {}),
      "app:preferences": JSON.stringify({ colors: "default", font: "inter", mode, layout: "centered", sidebar: "sidebar" })
    };
    await r.fulfill({ response: res, json: j });
  });
  for (const name of names) {
    try {
      await page.goto("about:blank");
      await page.goto(`${BASE}/#schedule/month`);
      await page.waitForSelector(".main-panel", { timeout: 20000 });
      await page.waitForTimeout(600);
      await set[name](page);
      await page.waitForTimeout(/home|reports|gantt|timecard/.test(name) ? 2300 : 1500);
      await page.screenshot({ path: join(OUT, `${name}-${mode}.jpg`), type: "jpeg", quality: 80 });
    } catch (e) {
      console.log(name, mode, String(e).split("\n")[0]);
    }
  }
  await ctx.close();
}
await Promise.all(
  ["light", "dark"].map(async (mode) => {
    await round(mode, mac, { width: 1440, height: 900 });
    await round(mode, phone, { width: 390, height: 844 });
  })
);
// signing in
if (!want || want.includes("signin"))
  for (const mode of ["light", "dark"]) {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await ctx.addInitScript((m) => {
      localStorage.setItem("buildflow.look", "recastable");
      localStorage.setItem("buildflow.look.mode", m);
    }, mode);
    const page = await ctx.newPage();
    await page.goto(`${BASE}/#create-account`);
    await page.waitForSelector(".onb");
    await page
      .locator(".onb .onb-link", { hasText: /log in/i })
      .first()
      .click();
    await page.waitForTimeout(1500);
    await page.screenshot({ path: join(OUT, `signin-${mode}.jpg`), type: "jpeg", quality: 80 });
    await ctx.close();
  }
await browser.close();
