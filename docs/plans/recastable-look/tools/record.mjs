// Records the videos of the plan, one frame at a time: time in the program stands still while a frame is drawn, so nothing stutters.
//   node docs/plans/recastable-look/tools/record.mjs <scene> [--peek]     scenes are in scenes.mjs; --peek keeps 1 frame in 12 (EVERY=12) and makes no video
// Needs the program running through serve.mjs, Chrome, and Playwright from PLAYWRIGHT_FROM (any package.json next to an installed one). Not part of BuildFlow.
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, rmSync, statSync } from "node:fs";
import { writeFile } from "node:fs/promises";
import { join } from "node:path";

const HERE = import.meta.dirname;
const { scenes } = await import(process.env.SCENES ?? "./scenes.mjs"); // SCENES: another plan's own file of scenes
const WORK = process.env.WORK ?? "/tmp/buildflow-look";
const BASE = process.env.BASE ?? "http://127.0.0.1:5200";
const { chromium } = createRequire(process.env.PLAYWRIGHT_FROM ?? join(HERE, "package.json"))(process.env.PLAYWRIGHT ?? "playwright-core");
const [, , name, flag] = process.argv;
const scene = scenes[name];
const peek = flag === "--peek";
const EVERY = Number(process.env.EVERY ?? 12);
const FPS = 60;
const STEP = 1000 / FPS;
if (!scene) {
  console.log(Object.keys(scenes).join("\n"));
  process.exit(1);
}
const SIZE = {
  mac: { width: 1440, height: 900, scale: 4 / 3, mbit: 4.5 },
  phone: { width: 390, height: 844, scale: 2, mbit: 3 },
  tablet: { width: 768, height: 1024, scale: 1.5, mbit: 3.5 }
}[scene.kind ?? "mac"];
const CUT = scene.cut ?? { x: 0, y: 0, width: SIZE.width, height: SIZE.height }; // the part of the window that is filmed
const ZOOM = scene.cut ? (scene.wide ?? 1440) / scene.cut.width / SIZE.scale : 1;

/** The time machine: it runs in every page, before anything else. Live until __freeze(), then time only passes with __step(ms). */
const machine = (at) => {
  const real = { now: performance.now.bind(performance), raf: window.requestAnimationFrame.bind(window) };
  const RealDate = Date;
  const born = at ?? RealDate.now();
  let now = 0,
    seq = 0,
    frozen = false,
    last = real.now(),
    frames = [];
  const timers = new Map(),
    seen = new WeakMap();
  performance.now = () => now;
  window.Date = class extends RealDate {
    constructor(...a) {
      if (a.length) super(...a);
      else super(born + now);
    }
    static now() {
      return born + now;
    }
  };
  window.setTimeout = (f, ms = 0, ...a) => {
    timers.set(++seq, { at: now + Math.max(0, Number(ms) || 0), f: () => (typeof f === "function" ? f(...a) : 0) });
    return seq;
  };
  window.setInterval = (f, ms = 0, ...a) => {
    const id = ++seq,
      every = Math.max(4, ms);
    const run = () => {
      timers.set(id, { at: now + every, f: run });
      f(...a);
    };
    timers.set(id, { at: now + every, f: run });
    return id;
  };
  window.clearTimeout = window.clearInterval = (id) => {
    timers.delete(id);
  };
  window.requestAnimationFrame = (f) => {
    const id = ++seq;
    frames.push([id, f]);
    return id;
  };
  window.cancelAnimationFrame = (id) => {
    frames = frames.filter(([i]) => i !== id);
  };
  const hold = () => {
    for (const a of document.getAnimations()) {
      if (a.timeline !== document.timeline) continue; // moved by scrolling, not by time
      if (a.id === "rc-waiting") {
        seen.delete(a); // stands at its beginning until it is scrolled to (look/moves.ts, onSight); its time starts then
        continue;
      }
      let from = seen.get(a);
      if (from === undefined) {
        if (a.playState === "paused") continue;
        from = now - (Number(a.currentTime) || 0) / (a.playbackRate || 1);
        if (a.pending || (Number(a.currentTime) || 0) < 60) from = now;
        seen.set(a, from);
        a.pause();
      } else if (a.playState === "finished") continue;
      else if (a.playState === "running") a.pause(); // started by hand after it was seen
      const t = (now - from) * (a.playbackRate || 1),
        end = a.effect?.getComputedTiming().endTime ?? 0;
      if (Number.isFinite(end) && t >= end) a.finish();
      else a.currentTime = t;
    }
  };
  // Stopped the moment they start, or a short fade is over before the next picture when the computer is busy.
  const animate = Element.prototype.animate;
  Element.prototype.animate = function (...a) {
    const made = animate.apply(this, a);
    if (frozen) {
      seen.set(made, now);
      made.pause();
    }
    return made;
  };
  for (const kind of ["transitionrun", "animationstart"]) document.addEventListener(kind, () => frozen && hold(), true);
  const pass = (ms) => {
    now += ms;
    for (let i = 0; i < 20; i++) {
      const due = [...timers].filter(([, t]) => t.at <= now).sort((a, b) => a[1].at - b[1].at || a[0] - b[0]);
      if (!due.length) break;
      for (const [id, t] of due)
        if (timers.get(id) === t) {
          timers.delete(id);
          try {
            t.f();
          } catch (e) {
            console.error(e);
          }
        }
    }
    const run = frames;
    frames = [];
    for (const [, f] of run)
      try {
        f(now);
      } catch (e) {
        console.error(e);
      }
  };
  const live = () => {
    if (frozen) return;
    const t = real.now();
    pass(t - last);
    last = t;
    real.raf(live);
  };
  real.raf(live);
  window.__freeze = () => {
    frozen = true;
    hold();
  };
  window.__thaw = () => {
    if (!frozen) return;
    frozen = false;
    last = real.now();
    for (const a of document.getAnimations())
      if (seen.has(a) && a.playState === "paused") {
        seen.delete(a);
        a.play();
      }
    real.raf(live);
  };
  window.__step = (ms) => {
    pass(ms);
    hold();
  };
};

/** The demo program has the maker's own name written into two places; the videos show the demo person instead. */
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

mkdirSync(WORK, { recursive: true });
const shared = process.env.WS;
const browser = shared ? await chromium.connect(shared) : await chromium.launch({ channel: "chrome", headless: true });
let failed = false;
let ctx;
try {
  const phone = scene.kind === "phone";
  ctx = await browser.newContext({
    viewport: { width: SIZE.width, height: SIZE.height },
    deviceScaleFactor: SIZE.scale,
    isMobile: phone,
    hasTouch: phone,
    ...(scene.guest ? {} : { storageState: process.env.STATE })
  });
  await ctx.addInitScript(machine, scene.at ? Date.parse(scene.at) : process.env.AT ? Date.parse(process.env.AT) : undefined);
  await ctx.addInitScript(mask);
  const look = scene.look ?? {};
  await ctx.addInitScript(
    (l) => {
      try {
        if (!l.compare) localStorage.setItem("buildflow.look", "recastable");
        if (!localStorage.getItem("buildflow.look.mode")) localStorage.setItem("buildflow.look.mode", l.mode ?? "light");
      } catch {
        /* a blank page has none */
      }
    },
    { ...look, compare: scene.compare }
  );
  const page = await ctx.newPage();
  page.setDefaultTimeout(40000);
  const problems = new Set();
  page.on("pageerror", (e) => problems.add(String(e.stack).slice(0, 300)));
  // the person's own choices, and TimeCard switched on, without writing either to the database
  const prefs = {
    colors: look.colors ?? "default",
    font: "inter",
    mode: look.mode ?? "light",
    layout: "centered",
    sidebar: look.sidebar ?? "sidebar"
  };
  let gate = null,
    open_ = null;
  await page.route("**/api/bootstrap*", async (r) => {
    await gate;
    const res = await r.fetch(),
      j = await res.json().catch(() => null);
    if (!j) return r.fulfill({ response: res });
    const d = j.data ?? j;
    if (Array.isArray(d.selectedProducts) && !d.selectedProducts.includes("time-cards")) d.selectedProducts.push("time-cards");
    scene.data?.(d);
    d.userSettings = { ...(d.userSettings ?? {}), "app:preferences": JSON.stringify(prefs) };
    return r.fulfill({ response: res, json: j });
  });
  const cdp = await ctx.newCDPSession(page);
  const out = join(WORK, name);
  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });
  let n = 0,
    drawn = 0,
    rolling = false,
    last = null,
    frozen = false;
  const frames = () => page.frames();
  const pointer = async () => {
    await page.evaluate((touch) => {
      if (document.getElementById("rec-pointer")) return;
      const p = document.createElement("div");
      p.id = "rec-pointer";
      p.style.cssText = `position:fixed;left:0;top:0;z-index:2147483647;pointer-events:none;opacity:0;${touch ? "width:44px;height:44px;margin:-22px;border-radius:50%;background:rgb(120 120 130/.38);box-shadow:0 0 0 1.5px rgb(255 255 255/.7)" : ""}`;
      if (!touch)
        p.innerHTML =
          '<svg width="24" height="26" viewBox="0 0 24 26" style="display:block;filter:drop-shadow(0 1px 2px rgb(0 0 0/.4))"><path d="M4 2v18l4.6-4.3 3 7 3.2-1.4-3-6.8H18z" fill="#111" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>';
      document.documentElement.append(p);
      window.__point = (x, y, o, s) => {
        p.style.transform = `translate(${x}px,${y}px) scale(${s})`;
        p.style.opacity = o;
      };
    }, phone);
  };
  const spot = { x: SIZE.width * 0.6, y: SIZE.height * 0.7, o: 0, s: 1 };
  const show = (o) => {
    Object.assign(spot, o);
    return page.evaluate(([x, y, a, s]) => window.__point?.(x, y, a, s), [spot.x, spot.y, spot.o, spot.s]);
  };
  const ease = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
  const kit = {
    page,
    base: BASE,
    size: SIZE,
    find: (target) => (typeof target === "string" ? page.locator(target).first() : target),
    /** Stops time. Everything before this ran at its own speed and is not in the video. */
    async freeze() {
      await pointer();
      await Promise.all(frames().map((f) => f.evaluate(() => window.__freeze?.()).catch(() => {})));
      frozen = true;
    },
    /** Lets the program run at its own speed again, between two takes of one video. */
    async thaw() {
      await Promise.all(frames().map((f) => f.evaluate(() => window.__thaw?.()).catch(() => {})));
      frozen = false;
    },
    roll(on = true) {
      rolling = on;
    },
    /** Holds the program's data back, so its opening can be filmed; the returned function lets it through. */
    hold() {
      gate = new Promise((ok) => (open_ = ok));
      return () => {
        gate = null;
        open_();
      };
    },
    /** Lets time pass, with a picture for every frame. `each(t)` is called with 0 to 1. */
    async go(ms, each) {
      const count = Math.max(1, Math.round(ms / STEP));
      for (let i = 1; i <= count; i++) {
        if (each) await each(i / count);
        if (frozen) await Promise.all(frames().map((f) => f.evaluate((s) => window.__step?.(s), STEP).catch(() => {})));
        else await page.waitForTimeout(STEP);
        if (!rolling) continue;
        n++;
        if (peek && n % EVERY) continue;
        const { data } = await cdp.send("Page.captureScreenshot", {
          format: "jpeg",
          quality: 92,
          optimizeForSpeed: true,
          clip: { ...CUT, scale: (peek ? 0.4 : 1) * ZOOM * SIZE.scale } // it counts from the page's own size, not the screen's
        });
        await last;
        last = writeFile(join(out, `${String(drawn++).padStart(5, "0")}.jpg`), Buffer.from(data, "base64"));
      }
    },
    async at(target) {
      if (typeof target === "object" && "x" in target) return target;
      const b = await kit.find(target).boundingBox();
      if (!b) throw new Error(`not there: ${target}`);
      return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
    },
    async mouse(target, ms = 520) {
      const to = await kit.at(target),
        from = { x: spot.x, y: spot.y };
      await kit.go(ms, async (t) => {
        const k = ease(t);
        await show({ x: from.x + (to.x - from.x) * k, y: from.y + (to.y - from.y) * k, o: 1 });
        await page.mouse.move(spot.x, spot.y);
      });
    },
    async tap(target, { after = 0, ms } = {}) {
      if (phone) {
        const p = await kit.at(target);
        await show({ x: p.x, y: p.y });
        await kit.go(150, (t) => show({ o: t, s: 1.25 - 0.25 * t }));
        await page.mouse.move(p.x, p.y);
        await page.mouse.down();
        await kit.go(80, (t) => show({ s: 1 - 0.16 * t }));
        await page.mouse.up();
        await kit.go(150, (t) => show({ o: 1 - t, s: 0.84 + 0.3 * t }));
      } else {
        await kit.mouse(target, ms);
        await page.mouse.down();
        await show({ s: 0.86 });
        await kit.go(80);
        await page.mouse.up();
        await show({ s: 1 });
      }
      if (after) await kit.go(after);
    },
    /** Turns the mouse wheel over something, one notch after the other. */
    async wheel(target, notches, { by = 100, gap = 1000 } = {}) {
      await kit.mouse(target);
      for (let i = 0; i < notches; i++) {
        await page.mouse.wheel(0, by);
        await kit.go(gap);
      }
    },
    /** Presses, carries it somewhere, and lets go. */
    async drag(from, to, { ms = 1100, after = 600 } = {}) {
      const a = await kit.at(from),
        b = await kit.at(to);
      if (phone) await show({ x: a.x, y: a.y, o: 1 });
      else await kit.mouse(a);
      await page.mouse.down();
      await show({ s: 0.86 });
      await kit.go(140);
      await kit.go(ms, async (t) => {
        const k = ease(t);
        await show({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k - Math.sin(k * Math.PI) * 24 });
        await page.mouse.move(spot.x, spot.y);
      });
      await kit.go(200);
      await page.mouse.up();
      await show({ s: 1, o: phone ? 0 : 1 });
      await kit.go(after);
    },
    async type(selector, text, ms = 60) {
      for (const letter of text) {
        await kit.find(selector).pressSequentially(letter);
        await kit.go(ms + (letter === " " ? 30 : 0));
      }
    },
    async key(k, after = 0) {
      await page.keyboard.press(k);
      if (after) await kit.go(after);
    },
    /** Scrolls like a flick: fast, then slower. */
    async scroll(by, ms = 1100, selector = ".content-scroll") {
      const from = await page.evaluate((s) => document.querySelector(s).scrollTop, selector);
      await kit.go(ms, (t) =>
        page.evaluate(
          ([s, y]) => {
            document.querySelector(s).scrollTop = y;
          },
          [selector, from + by * (1 - (1 - t) ** 3)]
        )
      );
    },
    /** Scrolls the list something is in until it shows. */
    async reveal(target, ms = 500) {
      const el = await kit.find(target).elementHandle();
      const [from, to] = await el.evaluate((e) => {
        let p = e.parentElement;
        while (p && !(p.scrollHeight > p.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(p).overflowY))) p = p.parentElement;
        window.__box = p;
        const a = e.getBoundingClientRect(),
          b = p.getBoundingClientRect();
        return [p.scrollTop, Math.max(0, Math.min(p.scrollHeight - p.clientHeight, p.scrollTop + a.top - b.top - b.height / 2))];
      });
      await kit.go(ms, (t) =>
        page.evaluate(
          (y) => {
            window.__box.scrollTop = y;
          },
          from + (to - from) * (1 - (1 - t) ** 3)
        )
      );
    },
    async hide() {
      await show({ o: 0 });
    },
    /** Opens the program at its own speed and waits until it stands. */
    async open(hash = "#dashboard", settle = 1500) {
      await page.goto(`${BASE}/${hash}`);
      await page.waitForSelector(scene.guest ? ".onb" : ".main-panel", { timeout: 90000 });
      await page.waitForTimeout(settle);
    },
    HUB: {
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
    },
    /** Goes to a page through the rail (or More on a phone), before or during the video. */
    async page_(p, after = 900) {
      if (phone) {
        const L = {
          dashboard: "Dashboard",
          bookmarks: "Bookmarks",
          schedule: "Schedule",
          month: "Month",
          kanban: "Kanban",
          gantt: "Gantt Chart",
          projects: "Projects",
          crews: "Crews",
          inventory: "Inventory",
          field: "Field Updates",
          delayIQs: "DelayIQs",
          reports: "Reports",
          timecard: "TimeCard",
          settings: "Settings"
        };
        await kit.tap(page.locator(".rc-tabs button").last(), { after: 500 });
        await kit.tap(page.locator(".rc-more-row", { hasText: new RegExp("^" + L[p]) }).first(), { after });
        return;
      }
      const slot = page.locator(`.hs-rail-slot[data-hub="${kit.HUB[p]}"]`),
        item = page.locator(`.hs-flyout [data-tutorial-id="nav-${p}"]`);
      if (rolling) {
        await kit.mouse(slot.locator("button").first(), 480);
        await kit.go(260);
        const name = page.locator(".rc-rail-name"); // resting on the name opens the menu
        if (await name.count()) {
          await kit.mouse(name, 220);
          await kit.go(320);
        }
        if (await item.count()) await kit.tap(item, { ms: 260 });
        else {
          await page.mouse.down();
          await kit.go(80);
          await page.mouse.up();
        }
        await kit.mouse({ x: SIZE.width * 0.55, y: SIZE.height * 0.62 }, 420);
        if (after) await kit.go(after);
        return;
      }
      await slot.locator("button").first().focus();
      await page.keyboard.press("ArrowRight"); // the menu's own key
      await page.waitForTimeout(300);
      if (await item.count()) await item.click();
      else await slot.locator("button").first().click();
      await page.mouse.move(SIZE.width * 0.6, 40);
      await page.waitForTimeout(1200);
    }
  };
  const t0 = Date.now();
  await scene.play(kit);
  await last;
  console.log(`${name}: ${n} frames, ${(n / FPS).toFixed(1)} s of video, made in ${Math.round((Date.now() - t0) / 1000)} s`);
  if (problems.size) console.log([...problems].slice(0, 4).join("\n"));
  if (!peek) {
    const film = join(WORK, "mp4");
    if (!existsSync(film)) execFileSync("swiftc", ["-O", join(HERE, "mp4.swift"), "-o", film]);
    const videos = process.env.VIDEOS ?? join(HERE, "../videos");
    mkdirSync(videos, { recursive: true });
    const file = join(videos, `${name}.mp4`);
    const even = (v) => Math.round(v / 2) * 2;
    console.log(
      String(
        execFileSync(film, [
          out,
          file,
          String(FPS),
          String(even(CUT.width * SIZE.scale * ZOOM)),
          String(even(CUT.height * SIZE.scale * ZOOM)),
          String(Math.round((scene.mbit ?? SIZE.mbit) * 1e6))
        ])
      ).trim(),
      `${(statSync(file).size / 1e6).toFixed(1)} MB`
    );
    rmSync(out, { recursive: true, force: true });
    // the Mac's video writer leaves a half copy of the file beside it
    for (const f of readdirSync(videos)) if (f.startsWith(`${name}.mp4.sb-`)) rmSync(join(videos, f));
  }
} catch (e) {
  failed = true;
  console.error(e);
} finally {
  await ctx?.close().catch(() => {});
  await browser.close().catch(() => {});
}
process.exit(failed ? 1 : 0);
