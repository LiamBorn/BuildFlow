// Takes the pictures of the program that the public pages show (client/public/landing/program/).
//   node docs/plans/launch/tools/honest-site/stills.mjs [name,name…]
// Needs the program running through docs/plans/recastable-look/tools/serve.mjs, Chrome, and Playwright from PLAYWRIGHT_FROM.
//   BASE   the page to photograph          STATE   a signed-in demo (Playwright storage state)
//   EMPTY  a signed-in empty workspace, for the four "first week" pictures (they fill it in as they go: a new one each time)
//   OUT    where the PNG files go; shrink.py makes the .webp files out of them
// Everything on the pictures is the demo workspace's made-up data. Not part of BuildFlow.
import { createRequire } from "node:module";
import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { XER, answers, morning } from "./sample.mjs";

const HERE = import.meta.dirname;
const BASE = process.env.BASE ?? "http://127.0.0.1:5200";
const OUT = process.env.OUT ?? "/tmp/buildflow-stills";
const AT = morning();
const { chromium } = createRequire(process.env.PLAYWRIGHT_FROM ?? join(HERE, "package.json"))(process.env.PLAYWRIGHT ?? "playwright-core");
const HUB = {
  dashboard: "home",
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
const go = async (page, to) => {
  const hub = page.locator(`.hs-rail-slot[data-hub="${HUB[to]}"]`);
  await hub.locator("button").first().focus();
  await page.keyboard.press("ArrowRight"); // the menu's own key
  await page.waitForTimeout(300);
  const item = page.locator(`.hs-flyout [data-tutorial-id="nav-${to}"]`);
  if (await item.count()) await item.click();
  else await hub.locator("button").first().click();
  await page.mouse.move(900, 24);
  await page.waitForTimeout(to === "dashboard" || to === "reports" || to === "timecard" ? 2200 : 1300);
};
const more = async (page, label) => {
  await page.locator(".rc-tabs button").last().click();
  await page.waitForTimeout(400);
  await page
    .locator(".rc-more-row", { hasText: new RegExp("^" + label) })
    .first()
    .click();
  await page.waitForTimeout(1500);
};
const scroll = async (page, by) => {
  await page.evaluate((y) => {
    document.querySelector(".content-scroll").scrollTop = y;
  }, by);
  await page.waitForTimeout(1100);
};
/** Brings something to the top of the page, a little below the bar. */
const top = async (page, target, gap = 84) => {
  const it = typeof target === "string" ? page.locator(target).first() : target.first();
  await it.evaluate((el, space) => {
    const box = document.querySelector(".content-scroll");
    box.scrollTop += el.getBoundingClientRect().top - box.getBoundingClientRect().top - space;
  }, gap);
  await page.waitForTimeout(1300);
};
/** A panel of Home or Schedule. */
const panel = (id) => `[data-dash-drag-id="${id}"]`;
const at = (to, y) => ({
  play: async (page) => {
    await go(page, to);
    if (y) await scroll(page, y);
  }
});
/** In the notifications: only what somebody should look at. */
const attention = async (page) => {
  await page.locator(".bfnt-tab", { hasText: "Needs attention" }).click();
  await page.waitForTimeout(900);
};
const chip = async (page, words) => {
  await page.locator(".rc-chip", { hasText: words }).first().click();
  await page.mouse.move(900, 24);
  await page.waitForTimeout(700);
};

const wide = { width: 1440, height: Number(process.env.LONG ?? 900) }; // LONG=2600 to see a whole page while choosing
const phone = { width: 390, height: 780 };
const step = { width: 1200, height: 760 };
const near = { x: 84, y: 60, width: 1032, height: 653.6 }; // the panel without the bars around it, in the same shape
const card = { width: 390, height: 832 }; // the four narrow pictures of the front page
/** name → { size, play(page), empty: in the empty workspace, as: a role, stay: go on from the picture before } */
const shots = {
  home: at("dashboard", 170),
  schedule: at("schedule"),
  alerts: {
    play: async (page) => {
      await go(page, "schedule");
      await top(page, panel("queue"));
    }
  },
  month: at("month", 590),
  kanban: at("kanban", 560),
  gantt: {
    play: async (page) => {
      await go(page, "gantt");
      await page.locator(".gantt-seg button", { hasText: "Week" }).click();
      await page.waitForTimeout(900);
      await scroll(page, 610);
    }
  },
  projects: at("projects", 505),
  crews: at("crews", 340),
  field: at("field", 330),
  delays: {
    play: async (page) => {
      await go(page, "delayIQs");
      await top(page, ".diq-panel");
    }
  },
  reports: at("reports", 330),
  timecard: at("timecard", 330),
  materials: {
    play: async (page) => {
      await go(page, "inventory");
      await chip(page, "Materials");
      await scroll(page, 425);
    }
  },
  equipment: {
    play: async (page) => {
      await go(page, "inventory");
      await chip(page, "Equipment");
      await scroll(page, 425);
    }
  },
  import: {
    play: async (page) => {
      await go(page, "projects");
      await page.getByRole("button", { name: "Import schedule" }).first().click();
      await page
        .locator('.sim-dialog input[type="file"]')
        .setInputFiles({ name: "cedar-street-clinic.xer", mimeType: "text/plain", buffer: Buffer.from(XER) });
      await page.waitForTimeout(1800);
    }
  },
  notifications: {
    play: async (page) => {
      await go(page, "schedule");
      await page.click(".notification-center > .icon-button");
      await page.waitForTimeout(1200);
      await attention(page);
    }
  },
  weather: {
    play: async (page) => {
      await go(page, "dashboard");
      await top(page, panel("weather"));
    }
  },
  // the smaller frames of the front page
  "part-job": {
    size: { width: 390, height: 690 },
    play: async (page) => {
      await more(page, "Kanban");
      await page.locator(".sched-kan-lane").nth(2).locator(".sched-kan-card").first().click();
      await page.waitForTimeout(1600);
      await page.locator(".gantt-drawer-facts").evaluate((el) => {
        for (let box = el.parentElement; box; box = box.parentElement) box.scrollTop = 0; // it opens at its first field
      });
      await page.waitForTimeout(300);
    }
  },
  "part-progress": {
    size: { width: 768, height: 850 },
    play: async (page) => {
      await go(page, "schedule");
      await top(page, panel("variances"));
    }
  },
  "part-reports": { size: { width: 768, height: 870 }, play: async (page) => go(page, "reports").then(() => scroll(page, 330)) },
  "part-materials": {
    size: { width: 1188, height: 900 },
    play: async (page) => {
      await go(page, "inventory");
      await chip(page, "Materials");
      await scroll(page, 425);
    }
  },
  "part-weather": {
    size: card,
    play: async (page) => {
      await more(page, "Dashboard");
      await top(page, panel("weather"), 84);
      await top(page, panel("weather"), 84); // the page above it has grown meanwhile
    }
  },
  "part-early": {
    size: card,
    play: async (page) => {
      await more(page, "DelayIQs");
      await top(page, ".diq-panel", 150);
    }
  },
  "part-bell": {
    size: card,
    play: async (page) => {
      await more(page, "Schedule");
      await page.click(".notification-center > .icon-button");
      await page.waitForTimeout(1300);
      await attention(page);
    }
  },
  "part-changed": {
    size: card,
    play: async (page) => {
      await more(page, "Schedule");
      await top(page, panel("digest"), 150);
    }
  },
  // the help center, on a phone
  "help-phone-week": {
    size: phone,
    as: "member",
    play: async (page) => more(page, "Kanban").then(() => top(page, ".sched-kan-lane", 140))
  },
  "help-phone-update": {
    size: phone,
    play: async (page) => {
      await more(page, "Field Updates");
      await page
        .getByRole("button", { name: /Add Field Update/ })
        .first()
        .click();
      await page.waitForTimeout(1500);
    }
  },
  "help-phone-hours": {
    size: phone,
    as: "member",
    play: async (page) => {
      await more(page, "TimeCard");
      await page.locator(".rc-chip", { hasText: "Put in today" }).first().click();
      await page.waitForTimeout(1500);
    }
  },
  // the help center's four steps, in a workspace of its own
  "help-crew": {
    empty: true,
    size: step,
    box: near,
    play: async (page) => {
      await go(page, "schedule");
      await top(page, panel("firstRun"));
      await page.getByLabel("Crew name").fill("Concrete Crew 1");
      await page.getByLabel("Crew lead").fill("Ana Reyes");
    }
  },
  "help-project": {
    empty: true,
    size: step,
    box: near,
    stay: true,
    play: async (page) => {
      await page.getByRole("button", { name: "Create crew" }).click();
      await page.getByText("Concrete Crew 1 — ready to book.").waitFor();
      await page.getByLabel("Project name").fill("Cedar Street Clinic");
      await page.getByLabel("Location").fill("Austin, TX");
      await page.waitForTimeout(5000); // the message at the bottom is gone by then
      await top(page, panel("firstRun"));
    }
  },
  "help-job": {
    empty: true,
    size: step,
    box: { x: 460, y: 0, width: 740, height: 468.67 },
    stay: true,
    play: async (page) => {
      await page.getByRole("button", { name: "Create project" }).click();
      await page.getByText("Cedar Street Clinic.").waitFor();
      await page.waitForTimeout(5000);
      await page.getByRole("button", { name: "Add a job" }).click();
      const form = page.locator(".schedule-job-create-form");
      await form.getByPlaceholder("Job name").fill("Pour slab, bay 2");
      await form.getByPlaceholder("Phase or scope").fill("Concrete");
      await page.waitForTimeout(700);
    }
  },
  "help-booking": {
    empty: true,
    size: step,
    box: near,
    stay: true,
    play: async (page) => {
      await page.locator('.schedule-job-create-form button[type="submit"]').click();
      await page.waitForTimeout(5500);
      await go(page, "month");
      await top(page, ".sched-cal", 150);
    }
  }
};

/** The demo has a real name written into two places; the pictures show the demo person instead. */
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
/** It is 9:12 in the pictures. Only the date moves; a stopped clock would also stop the page. */
const clock = (at) => {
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
const browser = await chromium.launch({ channel: "chrome", headless: true });
let failed = 0;
async function round(names, state) {
  let ctx,
    page,
    small = null,
    role,
    seen = false;
  for (const name of names) {
    const shot = shots[name];
    const size = shot.size ?? wide;
    if (small !== size || role !== shot.as) {
      await ctx?.close();
      seen = false;
      small = size;
      role = shot.as;
      ctx = await browser.newContext({
        viewport: size,
        deviceScaleFactor: 2,
        isMobile: size.width < 768,
        hasTouch: size.width < 768,
        storageState: JSON.parse(readFileSync(state, "utf8"))
      });
      await ctx.addInitScript(clock, AT);
      await ctx.addInitScript(mask);
      await ctx.addInitScript(() => {
        if (location.protocol === "about:") return; // the blank page between two pictures has no storage
        localStorage.setItem("buildflow.look", "recastable");
        localStorage.setItem("buildflow.look.mode", "light");
      });
      page = await ctx.newPage();
      page.setDefaultTimeout(9000);
      page.on("pageerror", (e) => console.log(name, "ERROR", String(e).slice(0, 200)));
      await page.route("**/api/**", answers({ as: shot.as, own: shot.empty }));
    }
    try {
      if (!shot.stay) {
        await page.goto("about:blank");
        await page.goto(`${BASE}/#schedule/month`);
        await page.waitForSelector(".main-panel", { timeout: 20000 });
        await page.waitForTimeout(700);
        if (!seen && size.width > 1000) {
          // the news card on Home is gone once the Updates page has been read
          await page.locator('.hs-rail-slot[data-hub="updates"] button').first().click();
          await page.waitForTimeout(900);
          seen = true;
        }
      }
      await shot.play(page);
      const file = join(OUT, `${name}.png`);
      if (shot.of) await page.locator(shot.of).first().screenshot({ path: file });
      else await page.screenshot({ path: file, clip: shot.box });
      console.log(name, "ok");
    } catch (e) {
      failed++;
      console.log(name, "FAILED", String(e).split("\n").slice(0, 3).join(" "));
      await page.screenshot({ path: join(OUT, `${name}-failed.png`) }).catch(() => {});
    }
  }
  await ctx?.close();
}
const chosen = Object.keys(shots).filter((n) => !want || want.includes(n));
const demo = chosen.filter((n) => !shots[n].empty);
const half = Math.ceil(demo.length / 2);
// two at a time: this Mac has other work to do as well
await Promise.all([round(demo.slice(0, half), process.env.STATE), round(demo.slice(half), process.env.STATE)]);
const steps = chosen.filter((n) => shots[n].empty);
if (steps.length && process.env.EMPTY) await round(steps, process.env.EMPTY);
await browser.close();
process.exit(failed ? 1 : 0);
