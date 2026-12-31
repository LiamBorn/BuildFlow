// The three films of the front page (client/public/landing). Each is as long and as large as the one it took the place of.
//   SCENES=$PWD/docs/plans/launch/tools/honest-site/scenes.mjs node docs/plans/recastable-look/tools/record.mjs hero-demo
// record.mjs takes 60 pictures a second and writes the file with $WORK/mp4. Put film30.swift there first, or small letters blur:
//   swiftc -O docs/plans/launch/tools/honest-site/film30.swift -o $WORK/mp4
// record.mjs says what else it needs. Everything on screen is the demo workspace's made-up data; nothing is written to it.
// The first picture of each film goes to POSTERS (a folder), as a JPEG.
import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import { answers, morning } from "./sample.mjs";

const AT = new Date(morning()).toISOString();
const STEP = 1000 / 60;
/** A day of the week the films stand in: 0 is its Monday. */
const day = (n) => {
  const at = new Date(morning());
  at.setDate(at.getDate() - ((at.getDay() + 6) % 7) + n);
  return `.sched-cal-cell[data-date="${at.toLocaleDateString("sv")}"]`;
};
const pill = (k, name) => k.page.locator(".rc-pill button", { hasText: new RegExp("^" + name) }).first();
const panel = (id) => `[data-dash-drag-id="${id}"]`;

/** Opens a page, stops time, and starts the film. Returns the function that lets it run on until it is exactly `frames` long. */
async function start(k, name, page, { frames, cut, wide, view, before }) {
  let count = 0,
    rolling = false;
  const { go, roll } = k;
  k.go = (ms, each) => {
    if (rolling) count += Math.max(1, Math.round(ms / STEP));
    return go(ms, each);
  };
  k.roll = (on = true) => roll((rolling = on));
  const size = view ?? { width: 1440, height: 786 };
  await k.page.setViewportSize(size);
  await k.page.route("**/api/**", answers());
  await k.open("#schedule/month", 700);
  // now and then Chrome keeps room for its own bar, and the page comes out too short: a black band under the program
  const fits = () => k.page.evaluate((s) => innerWidth === s.width && innerHeight === s.height, size);
  for (let i = 0; i < 8 && !(await fits()); i++) {
    await k.page.setViewportSize({ width: size.width, height: size.height + 1 });
    await k.page.setViewportSize(size);
    await k.page.waitForTimeout(400);
  }
  // the news card on Home is gone once the Updates page has been read
  await k.page.locator('.hs-rail-slot[data-hub="updates"] button').first().click();
  await k.page.waitForTimeout(900);
  await k.page_(page);
  await k.page.waitForTimeout(1500);
  await before?.();
  if (!(await fits())) throw new Error(`${name}: the window isn't ${size.width} x ${size.height}`);
  await k.freeze();
  if (process.env.POSTERS) {
    const cdp = await k.page.context().newCDPSession(k.page);
    const { data } = await cdp.send("Page.captureScreenshot", {
      format: "jpeg",
      quality: 96,
      clip: { ...cut, scale: wide / cut.width }
    });
    await writeFile(join(process.env.POSTERS, `${name}-poster.jpg`), Buffer.from(data, "base64"));
  }
  k.roll();
  return () => {
    if (count > frames) throw new Error(`${name} is ${count - frames} frames too long`);
    return k.go((frames - count) * STEP);
  };
}
/** Brings something a little below the bar, before the film starts. */
const to = async (k, target, gap) => {
  await k.find(target).evaluate((el, space) => {
    const box = document.querySelector(".content-scroll");
    box.scrollTop += el.getBoundingClientRect().top - box.getBoundingClientRect().top - space;
  }, gap);
  await k.page.waitForTimeout(1200);
};

const HERO = { cut: { x: 0, y: 0, width: 1440, height: 786 }, wide: 2400 };
// a wider window: the job panel docks beside the page, and the calendar keeps its width
const PLAN = { view: { width: 1700, height: 720 }, cut: { x: 470, y: 0, width: 1230, height: 574.9 }, wide: 1900 };
const WARN = { view: { width: 1700, height: 820 }, cut: { x: 72, y: 0, width: 1628, height: 760.9 }, wide: 1900 };

export const scenes = {
  // 26.4 s: Home, a job from Ready to In Progress on the Kanban, its panel, the Gantt chart.
  "hero-demo": {
    ...HERO,
    at: AT,
    mbit: Number(process.env.MBIT ?? 0.62),
    async play(k) {
      const end = await start(k, "hero-demo", "dashboard", { ...HERO, frames: 1586 });
      await k.go(1100);
      await k.scroll(560, 1300);
      await k.go(800);
      await k.scroll(700, 1300);
      await k.go(900);
      await k.tap('.hs-rail-slot[data-hub="schedule"] button', { after: 1000 });
      await k.tap(k.page.locator(".content-scroll button", { hasText: /^\d?\s*Kanban/ }).first(), { after: 900 });
      await k.scroll(555, 1100);
      await k.go(400);
      const lane = await k.page.locator(".sched-kan-lane").nth(2).boundingBox();
      const card = k.page.locator(".sched-kan-lane").nth(1).locator(".sched-kan-card", { hasText: "Logistics" });
      await k.drag(card, { x: lane.x + lane.width / 2, y: lane.y + 300 }, { after: 1500 });
      await k.tap(k.page.locator(".sched-kan-lane").nth(2).locator(".sched-kan-card", { hasText: "Logistics" }), { after: 1900 });
      await k.tap(".gantt-drawer-close", { after: 600 });
      await k.tap(pill(k, "Gantt"), { after: 1000 });
      await k.scroll(560, 1100);
      await k.go(1100);
      await k.tap(k.page.locator(".content-scroll button", { hasText: /^Week$/ }).first(), { after: 300 });
      await end();
    }
  },
  // 10 s: on the Month calendar, a job is dragged two days later, then opened in its job panel.
  "platform-plan": {
    ...PLAN,
    at: AT,
    mbit: Number(process.env.MBIT ?? 0.204),
    async play(k) {
      const end = await start(k, "platform-plan", "month", {
        ...PLAN,
        frames: 598,
        before: () => to(k, day(0), 130)
      });
      await k.go(500);
      const chip = () => k.page.locator(".sched-act:not(.is-milestone)", { hasText: "Riverwalk" }).first();
      const there = await k.page.locator(day(9)).boundingBox();
      await k.drag(chip(), { x: there.x + there.width / 2, y: there.y + 62 }, { ms: 1400, after: 1500 });
      await k.tap(chip(), { after: 1500 });
      await end();
    }
  },
  // 12.6 s: WeatherIQ's week on Home, and two jobs at weather risk opened one after the other.
  "platform-warn": {
    ...WARN,
    at: AT,
    mbit: Number(process.env.MBIT ?? 0.465),
    async play(k) {
      const end = await start(k, "platform-warn", "dashboard", {
        ...WARN,
        frames: 754,
        before: () => to(k, panel("weather"), 90)
      });
      const row = (n) => k.page.locator(".wiq-risk").nth(n);
      await k.go(1300);
      await k.tap(row(0), { after: 3700 });
      await k.key("Escape", 900);
      await k.tap(row(1), { after: 4000 });
      await k.key("Escape", 700);
      await end();
    }
  }
};
