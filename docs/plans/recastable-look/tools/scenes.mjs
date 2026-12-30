// What happens in each video. Everything on screen is the demo workspace's made-up data.
const AT = "2026-12-28T09:12:00"; // the videos all happen on one morning
const pill = (k, name) => k.page.locator(".rc-pill button", { hasText: new RegExp("^" + name) }).first();
const lens = { x: 1398, y: 486 }; // where the pill's ring stands in a 1440 x 900 window
const rail = (label) => `.hs-rail-btn[aria-label="${label}"]`;
/** Gets a page ready before the video starts. */
const ready = async (k, page, settle = 900) => {
  await k.open("#schedule/month", 700);
  await k.page_(page);
  await k.page.waitForTimeout(settle);
  await k.freeze();
  k.roll();
  await k.go(900);
};

/** Two programs on top of each other with a line between them: today's on the left of it, the new one on the right. */
const STAGE = `<!doctype html><meta charset=utf-8><style>*{box-sizing:border-box}body{margin:0;background:#0b0b0c;overflow:hidden;font:600 15px/22px Inter,system-ui}iframe{position:absolute;inset:0;width:100vw;height:100vh;border:0}#new{clip-path:inset(0 0 0 var(--x,100%))}#line{position:absolute;top:0;bottom:0;left:var(--x,100%);width:3px;margin-left:-1.5px;background:#fff;box-shadow:0 0 18px rgb(0 0 0/.5)}.tag{position:absolute;bottom:22px;padding:7px 16px;border-radius:99px;background:#0b0b0c;color:#fff;box-shadow:0 6px 24px rgb(0 0 0/.35);white-space:nowrap}#a{left:88px}#b{right:24px}.side{position:absolute;inset:0}#A{clip-path:inset(0 calc(100% - var(--x,100%)) 0 0)}#B{clip-path:inset(0 0 0 var(--x,100%))}#cover,#line,.side{pointer-events:none}#cover{position:absolute;inset:0;background:#0b0b0c;opacity:var(--c,0)}</style><iframe id=now name=now src="/?look=off#schedule/month"></iframe><iframe id=new name=new></iframe><div id=line></div><div class=side id=A><div class=tag id=a>Today</div></div><div class=side id=B><div class=tag id=b>New look</div></div><div id=cover></div>`;

export const scenes = {
  // 1. Today and the new look, on the same pages.
  compare: {
    compare: true,
    at: AT,
    async play(k) {
      const { page } = k,
        set = (n, v) => page.evaluate(([a, b]) => document.documentElement.style.setProperty(a, b), [n, v]);
      await page.route("**/__stage", (r) => r.fulfill({ contentType: "text/html", body: STAGE }));
      await page.goto(`${k.base}/__stage`);
      await page.frameLocator("#now").locator(".main-panel").waitFor({ timeout: 90000 });
      await page.evaluate(() => {
        document.getElementById("new").src = "/?look=recastable#schedule/month";
      });
      await page.frameLocator("#new").locator(".main-panel").waitFor({ timeout: 90000 });
      const nav = async (p) => {
        for (const id of ["now", "new"]) {
          await page.evaluate((i) => {
            document.getElementById("new").style.pointerEvents = i === "new" ? "" : "none";
          }, id);
          await set("--x", id === "new" ? "0%" : "100%");
          const f = page.frameLocator("#" + id),
            slot = f.locator(`.hs-rail-slot[data-hub="${k.HUB[p]}"]`),
            item = f.locator(`.hs-flyout [data-tutorial-id="nav-${p}"]`);
          await slot.hover();
          await page.waitForTimeout(350);
          if (await item.count()) await item.click();
          else await slot.locator("button").first().click();
          await page.mouse.move(800, 40);
          await page.waitForTimeout(1500);
        }
      };
      let first = true;
      for (const [p, down] of [
        ["dashboard", 0],
        ["schedule", 0],
        ["month", 0],
        ["kanban", 430],
        ["projects", 0],
        ["reports", 0]
      ]) {
        await nav(p);
        await page.waitForTimeout(900);
        for (const n of ["now", "new"])
          await page.frame({ name: n }).evaluate((y) => {
            const s = document.querySelector(".content-scroll");
            if (s && s.scrollHeight > s.clientHeight + 50) s.scrollTop = y;
            else scrollTo(0, y);
          }, down);
        await set("--x", "100%");
        await page.waitForTimeout(300);
        await k.freeze();
        if (first) await set("--c", "0");
        k.roll();
        if (!first) await k.go(160, (t) => set("--c", String(1 - t)));
        first = false;
        await k.go(560);
        await k.go(900, (t) => set("--x", `${100 - 100 * (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2)}%`));
        await k.go(1000);
        if (p !== "reports") await k.go(140, (t) => set("--c", String(t)));
        k.roll(false);
        await k.thaw();
      }
    }
  },
  // 3. Home, top to bottom, and arranging it.
  dashboard: {
    at: AT,
    async play(k) {
      await ready(k, "dashboard", 1600);
      await k.go(300);
      await k.mouse(".rc-chip >> nth=1", 600);
      await k.go(250);
      for (const by of [640, 700, 760, 820]) {
        await k.scroll(by, 1150);
        await k.go(420);
      }
      await k.scroll(-2920, 1500);
      await k.go(200);
      await k.tap(".hs-home-add", { after: 1300 });
      await k.key("Escape", 700);
      await k.tap(".hs-home-customize", { after: 1100 });
      await k.tap(".hs-home-customize", { after: 700 });
    }
  },
  // 4. Schedule, Month and Kanban, with a drag.
  schedule: {
    at: AT,
    async play(k) {
      await ready(k, "schedule", 1200);
      await k.scroll(620, 1200);
      await k.go(300);
      await k.scroll(-620, 800);
      await k.tap(pill(k, "Month"), { after: 900 });
      await k.scroll(560, 1000);
      await k.go(500);
      await k.tap(pill(k, "Kanban"), { after: 900 });
      await k.scroll(400, 900);
      await k.go(200);
      const lane = await k.page.locator(".sched-kan-lane").nth(2).boundingBox();
      await k.drag(k.page.locator(".sched-kan-card").nth(1), { x: lane.x + lane.width / 2, y: lane.y + 330 }, { after: 1500 });
    }
  },
  // 5. The Gantt chart.
  gantt: {
    at: AT,
    look: { mode: "dark" },
    async play(k) {
      await k.open("#schedule/month", 700);
      await k.page_("kanban");
      await k.page.waitForTimeout(500);
      await k.freeze();
      k.roll();
      await k.go(250);
      await k.tap(pill(k, "Gantt"), { after: 1500 });
      await k.tap(k.page.locator(".gantt-seg button", { hasText: "Week" }), { after: 900 });
      await k.scroll(520, 1100);
      await k.go(900);
      await k.tap(k.page.locator(".gantt-bar").first(), { after: 1500 });
      await k.tap(".gantt-drawer-close", { after: 900 });
    }
  },
  // 6. The lists: Projects, Crews, Inventory.
  lists: {
    at: AT,
    async play(k) {
      await ready(k, "projects", 1200);
      await k.tap(k.page.locator(".rc-chip", { hasText: "At risk" }), { after: 900 });
      await k.tap(k.page.locator(".rc-chip", { hasText: "All projects" }), { after: 700 });
      await k.tap(pill(k, "Crews"), { after: 1100 });
      await k.tap(k.page.locator(".hs-table .hs-link").first(), { after: 1300 });
      await k.key("Escape", 600);
      await k.page_("inventory", 1100);
      await k.scroll(420, 1000);
      await k.go(700);
    }
  },
  // 7. Field Updates and DelayIQs.
  field: {
    at: AT,
    look: { mode: "dark" },
    async play(k) {
      await ready(k, "field", 1200);
      await k.scroll(360, 900);
      await k.go(400);
      await k.scroll(-360, 700);
      await k.tap(k.page.getByRole("button", { name: "Add Field Update" }).first(), { after: 1400 });
      await k.key("Escape", 700);
      await k.tap(pill(k, "DelayIQs"), { after: 1200 });
      await k.tap(k.page.getByRole("button", { name: "Log DelayIQ" }).first(), { after: 1400 });
      await k.key("Escape", 700);
      await k.scroll(360, 900);
      await k.go(700);
    }
  },
  // 8. Reports and TimeCard.
  reports: {
    at: AT,
    async play(k) {
      await k.open("#schedule/month", 700);
      await k.page_("timecard");
      await k.page_("delayIQs");
      await k.page.waitForTimeout(700);
      await k.freeze();
      k.roll();
      await k.go(300);
      await k.page_("reports", 1600);
      await k.scroll(560, 1200);
      await k.go(700);
      await k.scroll(620, 1200);
      await k.go(700);
      await k.page_("timecard", 1600);
      await k.scroll(560, 1200);
      await k.go(900);
    }
  },
  // 9. A job, a dialog, notifications, search and the drawer behind the page.
  windows: {
    at: AT,
    async play(k) {
      await ready(k, "month", 900);
      await k.tap(".rc-top-left", { after: 1500 });
      await k.tap(".rc-drawer-head button", { after: 1000 });
      await k.tap(".notification-center > .icon-button", { after: 1300 });
      await k.tap(k.page.locator(".bfnt-tab").nth(1), { after: 900 });
      await k.tap(k.page.locator(".bfnt-head .bfnt-icon").last(), { after: 600 });
      await k.key("Meta+k", 900);
      await k.type(".cmdk input", "gan");
      await k.go(500);
      await k.key("Enter", 1300);
      await k.page_("kanban", 800);
      await k.scroll(430, 800);
      await k.tap(k.page.locator(".sched-kan-card").nth(3), { after: 1500 });
      await k.tap(".gantt-drawer-close", { after: 600 });
      await k.page_("projects", 800);
      await k.tap(k.page.getByRole("button", { name: "Import schedule" }), { after: 1200 });
      await k.key("Escape", 900);
    }
  },
  // 10. Settings, Light and Dark, the colour sets, and the sidebar with names.
  settings: {
    at: AT,
    async play(k) {
      const p = (t) => k.page.locator(".rc-window button", { hasText: new RegExp("^" + t + "$") }).first();
      await ready(k, "dashboard", 1300);
      await k.tap(rail("Settings"), { after: 1200 });
      await k.tap(p("Dark"), { after: 1300 });
      await k.tap(k.page.locator(".settings-nav-item", { hasText: "Notifications" }), { after: 700 });
      await k.tap(k.page.locator(".settings-toggle").nth(2), { after: 600 });
      await k.reveal(k.page.locator(".settings-nav-item", { hasText: "Billing" }));
      await k.tap(k.page.locator(".settings-nav-item", { hasText: "Billing" }), { after: 1100 });
      await k.reveal(k.page.locator(".settings-nav-item", { hasText: "Preferences" }));
      await k.tap(k.page.locator(".settings-nav-item", { hasText: "Preferences" }), { after: 700 });
      await k.tap(p("Labeled"), { after: 1200 });
      await k.tap(".settings-close-button", { after: 1300 });
      await k.tap(k.page.locator(".lbl-item", { hasText: "Month" }), { after: 1500 });
    }
  },
  // 11. A phone.
  phone: {
    kind: "phone",
    at: AT,
    async play(k) {
      await k.open("#schedule/month", 700);
      await k.page_("dashboard");
      await k.page.waitForTimeout(1400);
      await k.freeze();
      k.roll();
      await k.go(500);
      await k.scroll(520, 1100);
      await k.go(400);
      await k.scroll(-520, 800);
      await k.tap(".rc-tabs button >> nth=1", { after: 1100 });
      await k.tap(k.page.locator(".rc-phone-pages button", { hasText: "Kanban" }), { after: 1000 });
      await k.scroll(760, 1200);
      await k.go(200);
      await k.tap(k.page.locator(".sched-kan-card").first(), { after: 1300 });
      await k.tap(".gantt-drawer-close", { after: 700 });
      await k.page_("projects", 1000);
      await k.tap(".notification-center > .icon-button", { after: 1300 });
      await k.tap(k.page.locator(".bfnt-head .bfnt-icon").last(), { after: 600 });
      await k.tap(".rc-top-left", { after: 1300 });
      await k.tap(".rc-drawer-head button", { after: 900 });
    }
  },
  // 12. A tablet.
  tablet: {
    kind: "tablet",
    at: AT,
    look: { mode: "dark" },
    async play(k) {
      await ready(k, "dashboard", 1400);
      await k.go(300);
      await k.scroll(620, 1100);
      await k.go(500);
      await k.page_("schedule", 1100);
      await k.tap(pill(k, "Month"), { after: 1100 });
      await k.page_("crews", 1200);
      await k.tap(".notification-center > .icon-button", { after: 1300 });
    }
  },
  // 13. Signing in, and a new account.
  signin: {
    guest: true,
    at: AT,
    async play(k) {
      await k.open("#create-account", 1300);
      await k.page
        .locator(".onb .onb-link", { hasText: /log in/i })
        .first()
        .click();
      await k.page.waitForTimeout(1300);
      await k.freeze();
      k.roll();
      await k.go(600);
      await k.tap(".onb-input >> nth=0", { after: 150 });
      await k.type(".onb-input >> nth=0", "matt@buildflow.test", 40);
      await k.go(300);
      await k.tap(k.page.locator(".onb-link", { hasText: "Create an account" }), { after: 1300 });
      await k.tap(".onb-input >> nth=0", { after: 100 });
      await k.type(".onb-input >> nth=0", "Matt");
      await k.key("Tab", 100);
      await k.type(".onb-input >> nth=1", "Johnson");
      await k.go(1200);
    }
  },
  // 14. The four schedule pages in Dark, for their skies.
  dark: {
    at: AT,
    look: { mode: "dark" },
    async play(k) {
      await ready(k, "dashboard", 1500);
      await k.go(700);
      await k.page_("schedule", 1100);
      await k.tap(pill(k, "Month"), { after: 1000 });
      await k.tap(pill(k, "Kanban"), { after: 1000 });
      await k.tap(pill(k, "Gantt"), { after: 1200 });
      await k.page_("projects", 1100);
      await k.page_("reports", 1200);
    }
  },
  // 15. Every section one after the other, each with its own sky and picture: through the rail, and with the pill inside a section.
  sections: {
    at: AT,
    async play(k) {
      await ready(k, "dashboard", 1500);
      await k.page_("schedule", 1000);
      await k.wheel(lens, 3, { gap: 1300 });
      await k.page_("projects", 700);
      await k.tap(".rc-hero-field input", { after: 150 });
      await k.type(".rc-hero-field input", "medical", 55);
      await k.go(700);
      await k.tap(".rc-hero-clear", { after: 500 });
      await k.tap(pill(k, "Crews"), { after: 700 });
      await k.tap(k.page.locator(".rc-chip", { hasText: "On job" }), { after: 900 });
      await k.page_("inventory", 800);
      await k.tap('[aria-label="Hide the sidebar"]', { after: 1000 });
      await k.tap('[aria-label="Show the sidebar"]', { after: 1300 });
      await k.page_("field", 1000);
      await k.wheel(lens, 1, { gap: 1300 });
      await k.page_("reports", 700);
      await k.tap(k.page.locator(".rc-chip", { hasText: "Crew Efficiency" }), { after: 1500 });
      await k.page_("timecard", 1100);
      await k.page_("bookmarks", 1200);
    }
  },

  // The mouse wheel over the black pill: two pages, then four; at the end three notches in one go, which opens only the last page.
  wheel: {
    at: AT,
    async play(k) {
      await ready(k, "projects", 1500);
      await k.wheel(lens, 2, { gap: 1050 });
      await k.wheel(lens, 1, { by: -100, gap: 1000 });
      await k.page_("schedule", 500);
      await k.wheel(lens, 2, { gap: 1050 });
      await k.wheel(lens, 3, { gap: 280 });
      await k.go(1300);
    }
  },

  // Both black bars tuck into their edges and spring back out.
  bars: {
    at: AT,
    async play(k) {
      await ready(k, "crews", 1500);
      await k.tap('[aria-label="Hide the sidebar"]', { after: 900 });
      await k.tap('[aria-label="Show the sidebar"]', { after: 1300 });
      await k.tap('[aria-label="Hide the Operations pages"]', { after: 700 });
      await k.tap('[aria-label="Hide the sidebar"]', { after: 1000 });
      await k.tap('[aria-label="Show the sidebar"]', { after: 1100 });
      await k.tap('[aria-label="Show the Operations pages"]', { after: 1500 });
    }
  }
};
