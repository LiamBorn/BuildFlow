// One short scene for every movement in the animation plan. The twelve that are built show the program as it is; the others show
// it with trial.js switched on for that one movement.
//   SCENES=<this file> BASE=<a private copy of the program> node docs/plans/recastable-look/tools/record.mjs <scene> [--peek]
// Everything on screen is the demo workspace's made-up data. Scenes that save something need a fresh copy of the demo data each time.
import { readFileSync } from "node:fs";
import { join } from "node:path";
const AT = "2026-12-30T09:12:00";
const HERE = import.meta.dirname;
const trial = readFileSync(join(HERE, "trial.js"), "utf8");
const pictures = Object.fromEntries(
  ["clock", "calendar", "cards", "bars", "tower", "toolbox", "blueprint", "radio", "vest"].map((n) => [
    n,
    readFileSync(join(HERE, `../../../../client/public/look/${n}.svg`), "utf8")
  ])
);
const lens = { x: 1398, y: 486 };
const lane = (n) => `.sched-kan-lane:nth-child(${n})`;
const card = (k, name) => k.page.locator(".sched-kan-card", { hasText: name }).first();
const button = (k, sel, text) => k.page.locator(sel, { hasText: text }).first();

/** Opens a page of the program, scrolls to the part that matters, puts the trial in and stops time. `on` is what is switched on. */
const stand = async (k, page, { down = 0, settle = 1100, before, on, lead = 700 } = {}) => {
  await k.open("#schedule/month", 500);
  if (page !== "month" || !on) await k.page_(page);
  if (down) await scrollTo(k, down);
  await before?.();
  await k.page.waitForTimeout(settle);
  if (on) {
    await k.page.evaluate(`${trial};T.svg=${JSON.stringify(pictures)}`);
    await k.page.evaluate(on);
  }
  await k.freeze();
  await k.go(120);
  k.roll();
  await k.go(lead);
};
const scrollTo = (k, y) =>
  k.page.evaluate((v) => {
    document.querySelector(".content-scroll").scrollTop = v;
  }, y);
const top = (sel, at = 90) =>
  `document.querySelector(".content-scroll").scrollTop += document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect().top - ${at}`;
/** How far the page has to go down for something to stand near its top. */
const downTo = (k, sel, at) => k.page.evaluate(([q, y]) => document.querySelector(q).getBoundingClientRect().top - y, [sel, at]);

/** More months of made-up work, so the two charts have something to draw. */
const history = (d) => {
  const one = d.jobs[0];
  const past = [
    ["2026-07-06", 9, 24, 9],
    ["2026-08-10", 13, 27, 11],
    ["2026-09-07", 17, 26, 16],
    ["2026-10-05", 19, 29, 19],
    ["2026-11-09", 14, 28, 13]
  ];
  past.forEach(([start, days, labor, took], i) => {
    const end = (n) => new Date(Date.parse(start) + n * 1.4 * 864e5).toISOString().slice(0, 10);
    d.jobs.push({
      ...one,
      id: `past-${i}`,
      startDate: start,
      endDate: end(days),
      requiredLabor: labor,
      status: "Complete",
      percentComplete: 100,
      actualStart: start,
      actualFinish: end(took)
    });
  });
  [
    ["2027-01-11", 12, 40],
    ["2027-02-08", 16, 46],
    ["2027-03-08", 11, 38],
    ["2027-04-05", 7, 30]
  ].forEach(([start, days, labor], i) =>
    d.jobs.push({
      ...one,
      id: `next-${i}`,
      startDate: start,
      endDate: new Date(Date.parse(start) + days * 1.4 * 864e5).toISOString().slice(0, 10),
      requiredLabor: labor,
      status: "Planned",
      percentComplete: 0,
      actualStart: null,
      actualFinish: null
    })
  );
};
const wide = { at: AT, mbit: 3.6 };
const near = { ...wide, cut: { x: 160, y: 60, width: 1200, height: 750 } }; // closer, where small things move

export const scenes = {
  // 1
  gantt: {
    ...wide,
    async play(k) {
      let down;
      await stand(k, "kanban", {
        lead: 300,
        before: async () => {
          await k.page_("gantt");
          down = await downTo(k, ".schedule-control-row", 70);
          await k.page_("kanban");
        }
      });
      // the chart opens, and the page is scrolled to it while its bars come in
      await k.mouse(k.page.locator('.hs-rail-slot[data-hub="schedule"] button').first(), 420);
      await k.go(260);
      await k.tap(k.page.locator('.hs-flyout [data-tutorial-id="nav-gantt"]'), { ms: 260, after: 60 });
      await k.scroll(down, 420);
      await k.go(1900);
      await k.tap(button(k, ".gantt-seg button", "Day"), { after: 1900 });
      await k.tap(button(k, ".gantt-seg button", "Week"), { after: 1900 });
    }
  },
  // 2
  settle: {
    ...near,
    async play(k) {
      await stand(k, "gantt", {
        before: async () => {
          await button(k, ".gantt-seg button", "Day").click();
          await k.page.evaluate(top(".schedule-board", 78));
          await k.page.evaluate(() => (document.querySelector(".gantt-frame .gantt").scrollTop = 150));
        }
      });
      const b = await k.at('[data-feature-id="j-riverside-concrete"] .gantt-bar');
      await k.drag(b, { x: b.x + 100, y: b.y }, { ms: 900, after: 2300 });
    }
  },
  // 3
  ripple: {
    ...near,
    async play(k) {
      await stand(k, "gantt", {
        before: async () => {
          await button(k, ".gantt-seg button", "Day").click();
          await k.page.evaluate(top(".schedule-board", 78));
          await k.page.evaluate(() => (document.querySelector(".gantt-frame .gantt").scrollTop = 150));
        },
        on: `T.ripple({grab:"j-riverside-concrete",day:50,follow:[["j-downtown-retail","j-logistics-site","j-steelyard-conduit"],["j-techridge-paving"]]})`
      });
      const b = await k.at('[data-feature-id="j-riverside-concrete"] .gantt-bar');
      await k.drag(b, { x: b.x + 100, y: b.y }, { ms: 1000, after: 2700 });
    }
  },
  // 4
  kanban: {
    ...near,
    async play(k) {
      await stand(k, "kanban", { before: () => k.page.evaluate(top(".sched-kanban", 110)) });
      const to = await k.at(card(k, "Framing - Levels 2-4"));
      await k.drag(card(k, "Concrete - Level 3 Slab"), { x: to.x, y: to.y + 20 }, { ms: 1100, after: 2100 });
    }
  },
  // 6
  finish: {
    ...near,
    async play(k) {
      await stand(k, "kanban", { before: () => k.page.evaluate(top(".sched-kanban", 110)) });
      const to = await k.at(`${lane(5)} .sched-kan-empty`);
      await k.drag(card(k, "Framing - Levels 2-4"), { x: to.x, y: to.y + 40 }, { ms: 1000, after: 2500 });
    }
  },
  // 5
  month: {
    ...wide,
    async play(k) {
      await stand(k, "month", { before: () => k.page.evaluate(top(".sched-monthbar", 74)) });
      await k.tap(k.page.locator(".sched-monthnav .sched-icon-btn").last(), { after: 900 });
      await k.tap(k.page.locator(".sched-monthnav .sched-icon-btn").last(), { ms: 60, after: 1000 });
      await k.tap(k.page.locator(".sched-monthnav .sched-icon-btn").first(), { after: 1300 });
    }
  },
  // 7
  fill: {
    ...near,
    async play(k) {
      await stand(k, "projects", { lead: 300 });
      // the bars fill as the page opens, so it is scrolled to them at once
      await k.wheel(lens, 1, { gap: 540 });
      await k.scroll(430, 380);
      await k.go(1700);
      await scrollBack(k);
      await k.wheel(lens, 1, { gap: 540 });
      await k.scroll(430, 380);
      await k.go(1700);
    }
  },
  // 8
  charts: {
    ...near,
    data: history,
    async play(k) {
      await stand(k, "reports", { lead: 700, before: () => scrollTo(k, 0) });
      await k.scroll(730, 900);
      await k.go(2100);
    }
  },
  // 9
  morph: {
    ...near,
    data: history,
    async play(k) {
      await stand(k, "reports", {
        before: async () => {
          await scrollTo(k, 640);
        }
      });
      const pick = async (v) => {
        await k.page.locator(".rc-hero-bar select").selectOption({ index: v });
        await k.go(1500);
      };
      for (const v of [1, 0, 1]) await pick(v);
    }
  },
  // 10
  rows: {
    ...near,
    async play(k) {
      await stand(k, "projects", { before: () => k.page.evaluate(top(".rc-chips", 74)) });
      await k.tap(button(k, ".projects-page th button", "Progress"), { after: 1200 });
      await k.tap(button(k, ".projects-page th button", "Progress"), { ms: 60, after: 1200 });
      await k.tap(button(k, ".rc-chip", "At risk"), { after: 1100 });
      await k.tap(button(k, ".rc-chip", "All projects"), { after: 1300 });
    }
  },
  // 11
  fly: {
    ...wide,
    async play(k) {
      await stand(k, "projects", { down: 420 });
      await k.tap(button(k, ".projects-page tbody .hs-link", "Pinecrest"), { after: 1700 });
      await k.key("Escape", 700);
      await k.tap(button(k, ".projects-page tbody .hs-link", "Tech Ridge"), { after: 1700 });
    }
  },
  // 12
  added: {
    ...wide,
    async play(k) {
      let free;
      await k.page.route("**/api/projects", async (r) => {
        if (r.request().method() === "GET") return r.continue();
        await new Promise((ok) => (free = ok));
        await r.continue();
      });
      await stand(k, "projects", {
        before: async () => {
          await k.page.locator(".rc-chip.is-main").click();
          await k.page.waitForTimeout(500);
          const f = k.page.locator(".project-dialog input");
          await f.nth(0).fill("Lakeside Clinic");
          await f.nth(1).fill("Round Rock, TX");
          await f.nth(2).fill("210 Lakeside Dr, Round Rock, TX");
          await scrollTo(k, 420);
        },
        on: "T.newRow()"
      });
      await k.tap(k.page.locator(".project-dialog-actions button").last(), { after: 260 });
      free();
      await k.page.waitForTimeout(900);
      await scrollTo(k, 420);
      await k.go(2900);
    }
  },
  // 13
  gone: {
    ...near,
    async play(k) {
      await stand(k, "inventory", {
        down: 420,
        on: "T.goneRow()",
        before: async () => {
          await k.page.locator(".hs-table-wrap tbody tr", { hasText: "Electrical Conduit" }).locator(".hs-row-action").last().click();
        }
      });
      await k.tap(k.page.locator('[role="alertdialog"] button, [role="dialog"] button').last(), { after: 2300 });
    }
  },
  // 14
  highlight: {
    ...near,
    async play(k) {
      await stand(k, "crews", { down: 420, on: "T.highlight()" });
      const at = async (n) => {
        const b = await k.at(k.page.locator(".hs-table-wrap tbody tr").nth(n));
        return { x: 520 + n * 14, y: b.y };
      };
      await k.mouse(await at(1), 520);
      await k.go(300);
      await k.mouse(await at(4), 620);
      await k.go(260);
      await k.mouse(await at(7), 420);
      await k.go(260);
      await k.mouse(await at(2), 520);
      await k.go(600);
    }
  },
  // 15
  save: {
    ...wide,
    cut: { x: 800, y: 500, width: 640, height: 400 },
    async play(k) {
      let free;
      await k.page.route("**/api/projects/*", async (r) => {
        if (r.request().method() === "GET") return r.continue();
        const done = r.fetch();
        await new Promise((ok) => (free = ok));
        await r.fulfill({ response: await done });
      });
      await stand(k, "projects", {
        down: 420,
        before: () => button(k, ".projects-page tbody .hs-link", "Harborview").click()
      });
      await k.tap(k.page.locator(".project-dialog-actions button").last(), { after: 160 });
      await k.mouse({ x: 1185, y: 775 }, 420); // out of the way of the ring
      await k.go(620);
      free();
      await k.page.waitForTimeout(600); // the answer travels at its own speed, while the film stands still
      await k.go(1300);
    }
  },
  // 16
  shake: {
    ...wide,
    cut: { x: 180, y: 170, width: 880, height: 550 },
    async play(k) {
      await stand(k, "timecard", {
        on: "0", // the trial is started by hand below
        before: async () => {
          await k.page.locator('input[type="time"]').nth(0).fill("09:00");
          await k.page.locator('input[type="time"]').nth(1).fill("08:30");
          await k.page.evaluate(top('input[type="date"]', 250));
        }
      });
      const submit = button(k, "button", "Submit time");
      for (let i = 0; i < 2; i++) {
        await k.mouse(submit, i ? 60 : 520);
        await k.page.mouse.down();
        await k.go(80);
        await k.page.mouse.up();
        await k.page.evaluate(`T.shake('input[type="time"]:nth-of-type(1)')`);
        await k.go(1500);
      }
    }
  },
  // 17
  bell: {
    ...wide,
    cut: { x: 912, y: 0, width: 528, height: 330 },
    async play(k) {
      await stand(k, "projects", { settle: 1500, on: "0" }); // the trial is started by hand
      await k.page.evaluate("T.bell()");
      await k.go(1300);
      await k.page.evaluate("T.bell()");
      await k.go(1700);
    }
  },
  // 18
  pictures: {
    ...wide,
    cut: { x: 240, y: 0, width: 960, height: 600 },
    async play(k) {
      await stand(k, "crews", { lead: 1500 });
      await k.wheel(lens, 1, { gap: 2300 });
      await k.page_("month", 1700);
      await k.wheel(lens, 1, { gap: 2300 });
      await k.page_("reports", 2100);
      await k.page_("timecard", 2300);
    }
  },
  // 19
  rise: {
    ...wide,
    async play(k) {
      await stand(k, "dashboard", { settle: 1600, on: `T.rise(".ss-band, .dash-board > *, .ss-projects > li")` });
      await k.scroll(620, 1000);
      await k.go(500);
      await k.scroll(560, 1000);
      await k.go(500);
      await k.scroll(560, 1000);
      await k.go(900);
    }
  },
  // 20
  sky: {
    ...wide,
    cut: { x: 240, y: 0, width: 960, height: 600 },
    async play(k) {
      await stand(k, "projects", { settle: 1500, on: "T.sky()" });
      await k.mouse({ x: 260, y: 130 }, 900);
      await k.mouse({ x: 1180, y: 90 }, 1500);
      await k.mouse({ x: 1000, y: 330 }, 700);
      await k.mouse({ x: 340, y: 260 }, 1300);
      await k.go(700);
    }
  },
  // 21
  circle: {
    ...wide,
    async play(k) {
      await stand(k, "projects", {
        settle: 1200,
        on: "T.circle()",
        before: async () => {
          await k.page.locator('.hs-rail-btn[aria-label="Settings"]').click();
          await k.page.waitForTimeout(700);
          await button(k, "button", "Preferences").click();
        }
      });
      await k.tap(button(k, "button.pref-seg", "Dark"), { after: 1500 });
      await k.tap(button(k, "button.pref-seg", "Light"), { after: 1300 });
    }
  }
};
async function scrollBack(k) {
  const y = await k.page.evaluate(() => document.querySelector(".content-scroll").scrollTop);
  await k.scroll(-y, 700);
}
