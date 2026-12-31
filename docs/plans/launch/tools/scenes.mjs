// One short scene for every new feature in the launch plan. None of them is built: tools/mock.mjs draws them inside the real pages of a private copy.
//   SCENES=<this file> BASE=<a private copy of the program> node docs/plans/recastable-look/tools/record.mjs <scene> [--peek]
// All names, numbers and messages are made up; the phone numbers are 555 numbers.
import { mock } from "./mock.mjs";
const AT = "2026-12-30T09:12:00";

/** Opens a page of the program with the new parts ready, and stops time. */
const stand = async (k, page, { down = 0, set, lead = 500, settle = 1000 } = {}) => {
  await k.open("#schedule/month", 500);
  await k.page_(page);
  await k.page.evaluate(mock);
  if (set) await k.page.evaluate(set);
  if (down)
    await k.page.evaluate((v) => {
      document.querySelector(".content-scroll").scrollTop = v;
    }, down);
  await k.page.waitForTimeout(settle);
  await k.freeze();
  await k.go(100);
  k.roll();
  await k.go(lead);
};
const run = (k, f, a) => k.page.evaluate(f, a);

export const scenes = {
  /* 1. The crews get their day on their phone, and the office sees who has seen it. */
  send: {
    at: AT,
    async play(k) {
      await stand(k, "schedule", {
        set: () => {
          const { chip, panel, icon, I } = LP;
          const rows = [
            ["MJ", "Concrete Crew 1", "Mike Johnson", "Riverside Office Building", "6:30 AM"],
            ["CR", "Framing Crew 2", "Carlos Ramirez", "Harborview Apartments", "7:00 AM"],
            ["JL", "Utility Crew 3", "Jessica Lee", "Logistics Warehouse", "7:00 AM"],
            ["PP", "MEP Crew 5", "Priya Patel", "Pinecrest Medical Center", "7:30 AM"]
          ];
          chip("Export", "Send to crews", "send", "lp-go").onclick = () =>
            panel(
              ".rc-chip.is-main",
              `<span class="x">${icon(I.x)}</span><small>Tomorrow · Thursday, December 31</small><div><h2>Send crews their day</h2><p class="m" style="font-size:13.5px;margin-top:4px">Each crew lead gets a text with where, when and what to bring.</p></div>
              <div class="l">${rows.map((r, i) => `<div class="r" id="lp-r${i}"><span class="av">${r[0]}</span><div><b>${r[1]}</b><small>${r[3]}<br>${r[4]} · ${r[2]}</small></div><span class="p">Ready</span></div>`).join("")}</div>
              <div class="f"><button class="b">Cancel</button><button class="b is" id="lp-send">${icon(I.send, 16)}Send to 4 crews</button></div>`
            );
        }
      });
      await k.tap("#lp-go", { after: 900 });
      await k.go(350);
      await k.tap("#lp-send", { after: 160 });
      await run(k, () => {
        const b = LP.$("#lp-send");
        b.className = "b ok";
        LP.pop(b, `${LP.icon(LP.I.check, 16)}Sent`);
        [0, 1, 2, 3].forEach((i) =>
          setTimeout(() => {
            const p = LP.$(`#lp-r${i} .p`);
            p.className = "p in";
            LP.pop(p, "Sent");
          }, 140 * i)
        );
        setTimeout(() => {
          const p = LP.el(`<div class="lp-phone"><div>
            <p class="m">BuildFlow · Concrete Crew 1</p><h3>Thursday,<br>December 31</h3>
            <div class="c"><b>Riverside Office Building</b><div class="k">${LP.icon(LP.I.clock)}6:30 AM, main gate</div><div class="k">${LP.icon(LP.I.pin)}123 Riverfront Blvd</div><div class="k">${LP.icon(LP.I.hammer)}Pour the level 4 deck</div><div class="k">${LP.icon(LP.I.crew)}8 people · Pump #2</div></div>
            <div class="c"><div class="k">${LP.icon(LP.I.sun)}41°, dry until 3 PM</div></div>
            <button class="lp-b is" id="lp-got" style="height:52px;margin-top:auto;font-size:16px">Got it</button><button class="lp-b" id="lp-no" style="height:46px;background:#e6e6ea;color:#18181b">There's a problem</button></div></div>`);
          document.body.append(p);
          LP.in(p, { y: 60, ms: 520 });
        }, 900);
      });
      await k.go(2000);
      await k.go(500);
      await k.tap("#lp-got", { after: 60, ms: 700 });
      await run(k, () => {
        const b = LP.$("#lp-got");
        b.className = "lp-b ok";
        LP.pop(b, `${LP.icon(LP.I.check)}Got it, 9:12 AM`);
        const got = (i, t, d) =>
          setTimeout(() => {
            const p = LP.$(`#lp-r${i} .p`);
            p.className = "p ok";
            LP.pop(p, LP.icon(LP.I.check, 13) + t);
          }, d);
        got(0, "Got it", 380);
        got(2, "Got it", 1250);
        got(1, "Got it", 1900);
      });
      await k.go(3300);
    }
  },

  /* 2. A customer follows the job on a page of their own, without an account. */
  share: {
    at: AT,
    async play(k) {
      await stand(k, "projects", {
        set: () => {
          const { chip, panel, icon, I } = LP;
          const row = (id, t, s, on) => `<div class="r"><div><b>${t}</b><small>${s}</small></div><span class="sw${on ? " on" : ""}" id="${id}"></span></div>`;
          chip("Completed", "Share with customer", "share", "lp-go").onclick = () =>
            panel(
              ".rc-chip.is-main",
              `<span class="x">${icon(I.x)}</span><small>Riverside Office Building</small><div><h2>Share with the customer</h2><p class="m" style="font-size:13.5px;margin-top:4px">They open a link. No account, and nothing they can change.</p></div>
              <div class="l">${row("a1", "Dates and phases", "Always up to date", true)}${row("a2", "Photos from the site", "Only the ones you mark", false)}${row("a3", "Crew names", "Off: they see trades, not people", false)}<div class="r" style="background:none;padding:4px 12px"><small>Money, hours and notes are never shown.</small></div></div>
              <div class="r"><div><small>The link stops working</small><b>When the job is done</b></div>${icon('<path d="m6 9 6 6 6-6"/>')}</div>
              <div class="f"><button class="b">Turn off</button><button class="b is" id="lp-copy">${icon(I.copy, 16)}Copy link</button></div>`
            );
        }
      });
      await k.tap("#lp-go", { after: 1100 });
      await k.tap("#a2", { after: 30 });
      await run(k, () => LP.$("#a2").classList.add("on"));
      await k.go(500);
      await k.tap("#lp-copy", { after: 60 });
      await run(k, () => {
        const b = LP.$("#lp-copy");
        b.className = "b ok";
        LP.pop(b, `${LP.icon(LP.I.check, 16)}Copied`);
        const bar = (n, a, w, c, s) => `<div style="display:grid;grid-template-columns:150px 1fr 96px;align-items:center;gap:14px;padding:9px 0;border-top:1px solid #eeeff1"><b style="font-weight:600">${n}</b><div style="height:14px;border-radius:99px;background:#eeeff1;position:relative"><i class="g" style="position:absolute;left:${a}%;width:${w}%;top:0;bottom:0;border-radius:99px;background:${c};transform-origin:0 50%"></i></div><span style="font-size:12.5px;color:#5c5c64;text-align:right">${s}</span></div>`;
        const pic = (a, b, d) => `<div class="ph" style="height:112px;border-radius:14px;background:linear-gradient(180deg,${a},${b});position:relative;overflow:hidden">${d}</div>`;
        setTimeout(() => {
          const w = LP.el(`<div class="lp-web"><div class="t"><i></i><i></i><i></i><span>Your customer's page</span></div><div style="height:128px;padding:24px 34px;background:linear-gradient(180deg,#63bffe,#fff)"><div style="display:flex;justify-content:space-between;align-items:flex-start"><div><h2 style="font-size:27px;font-weight:650;line-height:1.15">Riverside Office Building</h2><p style="margin-top:4px;color:#3f3f46">123 Riverfront Blvd, Austin</p></div><span class="lp-p ok" style="font-size:13px;padding:7px 13px;background:#e3f5e9;color:#137a3c">On track</span></div></div>
          <div style="padding:6px 34px 26px"><div style="display:flex;gap:44px;margin-bottom:14px"><div><small style="color:#5c5c64">Done</small><div style="font-size:30px;font-weight:650"><span id="lp-n">0</span>%</div></div><div><small style="color:#5c5c64">Finish</small><div style="font-size:30px;font-weight:650">Mar 19</div></div><div><small style="color:#5c5c64">Next up</small><div style="font-size:30px;font-weight:650">Level 4 deck</div></div></div>
          ${bar("Foundation", 0, 30, "#137a3c", "Done")}${bar("Framing", 24, 36, "#1892fc", "Until Jan 16")}${bar("Roof and walls", 52, 26, "#b9dcfb", "From Jan 18")}${bar("Finishes", 74, 26, "#b9dcfb", "From Feb 15")}
          <h3 style="font-size:15px;margin:18px 0 10px">Latest photos</h3><div style="display:grid;grid-template-columns:repeat(3,1fr);gap:12px">
          ${pic("#9fd4fb", "#e8f4fe", '<i style="position:absolute;inset:auto 18% 0 18%;height:74%;background:repeating-linear-gradient(90deg,#8a4b2a 0 6px,transparent 6px 34px),repeating-linear-gradient(0deg,#a65b34 0 6px,transparent 6px 27px)"></i>')}
          ${pic("#ffcf92", "#fff1de", '<i style="position:absolute;left:0;right:0;bottom:0;height:44%;background:#9b9b9f"></i><i style="position:absolute;left:14%;bottom:40%;width:58%;height:7px;background:#e0661c;transform:rotate(-13deg)"></i>')}
          ${pic("#a9dcff", "#f1f9ff", '<i style="position:absolute;left:62%;bottom:0;width:7px;height:88%;background:#e0a23c"></i><i style="position:absolute;left:20%;top:14%;width:62%;height:6px;background:#e0a23c"></i><i style="position:absolute;left:14%;bottom:0;width:36%;height:52%;background:#5b7fa6"></i>')}</div></div></div>`);
          document.body.append(w);
          LP.in(w, { y: 50, ms: 520 });
          w.querySelectorAll(".g").forEach((g, i) => g.animate([{ transform: "scaleX(0)" }, { transform: "none" }], { duration: 640, delay: 420 + i * 110, easing: "cubic-bezier(.22,1,.36,1)", fill: "backwards" }));
          w.querySelectorAll(".ph").forEach((g, i) => LP.in(g, { y: 16, delay: 900 + i * 110 }));
          const t0 = performance.now();
          const tick = () => {
            const t = Math.min(1, (performance.now() - t0 - 350) / 800);
            LP.$("#lp-n").textContent = Math.round(62 * (1 - (1 - Math.max(0, t)) ** 3));
            if (t < 1) requestAnimationFrame(tick);
          };
          tick();
        }, 650);
      });
      await k.mouse({ x: 1120, y: 690 }, 500);
      await k.go(4000);
    }
  },

  /* 3. The day's log writes itself from what was already sent in. */
  log: {
    at: "2026-12-30T16:10:00",
    async play(k) {
      await stand(k, "field", {
        set: () => {
          const { chip, panel, icon, I } = LP;
          const row = (p, t, s) => `<div class="r q"><span class="ic">${icon(I[p])}</span><div><b>${t}</b><small>${s}</small></div></div>`;
          chip("zzz", "Daily log", "log", "lp-go").onclick = () =>
            panel(
              ".hs-row-action.edit",
              `<span class="x">${icon(I.x)}</span><small>Harborview Apartments</small><div><h2>Daily log, December 30</h2><p class="m" style="font-size:13.5px;margin-top:4px">Filled in from what your crews already sent today.</p></div>
              <div class="l">${row("sun", "47°, dry", "Wind 8 mph, no lost time")}${row("crew", "Framing Crew 2", "6 people · 48 hours from TimeCard")}${row("hammer", "Level 4 framing at 55%", "Was 48% yesterday")}${row("alert", "Waiting on inspection", "Reported 3:45 PM")}${row("image", "3 photos", "From Carlos Ramirez")}</div>
              <div class="l"><small>Anything else?</small><div class="r" style="min-height:58px;align-items:flex-start"><span id="lp-note" style="outline:none"></span></div></div>
              <div id="lp-sig" style="height:62px;display:flex;align-items:center;gap:12px"></div>
              <div class="f"><button class="b">Save as PDF</button><button class="b is" id="lp-sign">Sign and save</button></div>`
            );
        }
      });
      await k.tap("#lp-go", { after: 60 });
      await run(k, () => document.querySelectorAll(".mk .q").forEach((e, i) => LP.in(e, { y: 18, delay: 380 + i * 170 })));
      await k.go(1900);
      await k.mouse("#lp-note", 400);
      for (const c of "Crane leaves Friday at noon.") {
        await run(k, (x) => (LP.$("#lp-note").textContent += x), c);
        await k.go(38);
      }
      await k.go(250);
      await k.tap("#lp-sign", { after: 60 });
      await run(k, () => {
        const s = LP.$("#lp-sig");
        s.innerHTML = `<svg viewBox="0 0 170 60" width="170" height="60" fill="none" stroke="var(--rc-ink)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path pathLength="1" stroke-dasharray="1" d="M8 44C14 20 20 12 24 14c5 3-4 26 0 28 5 2 12-24 17-24 4 0-3 22 2 23 6 1 8-12 15-12 5 0 1 10-4 10-6 0 2-11 9-10 5 1 0 10 5 10s6-16 9-24c-5 14-5 24 0 24 6 0 8-20 12-28-6 14-8 28-2 28 9 0 12-14 20-14 6 0 2 13 9 13 9 0 12-9 34-11"/></svg><small>Matt Johnson<br>4:10 PM</small>`;
        s.querySelector("path").animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 1050, easing: "cubic-bezier(.5,0,.3,1)", fill: "both" });
        setTimeout(() => {
          const b = LP.$("#lp-sign");
          b.className = "b ok";
          LP.pop(b, `${LP.icon(LP.I.check, 16)}Saved`);
        }, 1150);
      });
      await k.go(3000);
    }
  },

  /* 4. Lists from a spreadsheet, instead of typing them in one by one. */
  lists: {
    at: AT,
    async play(k) {
      await stand(k, "crews", {
        set: () => {
          const { chip, panel, icon, I } = LP;
          chip("Overbooked", "Import list", "up", "lp-go").onclick = () =>
            panel(
              ".rc-chip.is-main",
              `<span class="x">${icon(I.x)}</span><small>Crews</small><div><h2>Bring your crews in</h2><p class="m" style="font-size:13.5px;margin-top:4px">From Excel, Google Sheets or another program. Projects and materials work the same way.</p></div>
              <div id="lp-drop" style="border:2px dashed var(--rc-line-dashed,#c4c4cc);border-radius:18px;height:150px;display:grid;place-items:center;text-align:center;transition:background 200ms,border-color 200ms"><div>${icon(I.up, 24)}<p style="margin-top:8px;font-weight:600">Drop your file here</p><small>.csv or .xlsx</small></div></div><div id="lp-map" class="l"></div>
              <div class="f"><button class="b">Cancel</button><button class="b is" id="lp-add" style="opacity:.45">Add crews</button></div>`
            );
        }
      });
      await k.tap("#lp-go", { after: 900 });
      await run(k, () => {
        const f = LP.el(`<div id="lp-file" style="position:fixed;left:640px;top:560px;z-index:2147483000;display:flex;align-items:center;gap:10px;background:#fff;color:#18181b;border-radius:14px;padding:12px 16px;box-shadow:0 16px 40px rgb(0 0 0/.28);font:600 14px/1.2 'Inter Variable',Inter,sans-serif"><span style="color:#137a3c">${LP.icon(LP.I.file, 22)}</span>crews.xlsx</div>`);
        document.body.append(f);
        LP.in(f, { y: 24 });
      });
      await k.mouse({ x: 700, y: 584 }, 600);
      await k.page.mouse.down();
      const box = await k.at("#lp-drop");
      const from = { x: 700, y: 584 };
      await k.go(850, async (t) => {
        const e = t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
        const p = { x: from.x + (box.x - from.x) * e, y: from.y + (box.y - from.y) * e };
        await k.page.evaluate(
          ([x, y, over]) => {
            const f = LP.$("#lp-file");
            f.style.left = `${x - 60}px`;
            f.style.top = `${y - 24}px`;
            f.style.transform = "rotate(-3deg)";
            window.__point(x, y, 1, 0.86);
            if (over) Object.assign(LP.$("#lp-drop").style, { background: "var(--rc-select)", borderColor: "var(--rc-accent)" });
          },
          [p.x, p.y, t > 0.72]
        );
      });
      await k.page.mouse.up();
      await run(k, () => {
        LP.$("#lp-file").remove();
        const d = LP.$("#lp-drop");
        d.style.cssText = "height:auto;border:0";
        d.innerHTML = `<div class="r" style="width:100%;text-align:left"><span class="ic" style="color:var(--rc-ok)">${LP.icon(LP.I.file)}</span><div><b>crews.xlsx</b><small>24 rows, 5 columns</small></div><span class="p ok">Read</span></div>`;
        LP.in(d.firstElementChild, { y: 10 });
        const cols = [["Crew", "Name"], ["Foreman", "Crew lead"], ["Cell", "Phone"], ["Trade", "Specialty"], ["Headcount", "Size"]];
        LP.$("#lp-map").innerHTML = `<small>Your columns and where they go</small>` + cols.map(([a, b]) => `<div class="r q"><div><b>${a}</b></div>${LP.icon(LP.I.arrow, 16)}<div><b>${b}</b></div><span class="p" style="opacity:0">${LP.icon(LP.I.check, 13)}</span></div>`).join("") + `<div class="r q" style="background:var(--rc-warn-bg)"><div><b style="color:var(--rc-warn)">2 crews have no crew lead</b><small>They come in too. You can add the name later.</small></div></div>`;
        document.querySelectorAll("#lp-map .q").forEach((e, i) => {
          LP.in(e, { y: 14, delay: 160 + i * 120 });
          const p = e.querySelector(".p");
          if (p)
            setTimeout(() => {
              p.style.opacity = 1;
              p.className = "p ok";
              LP.pop(p);
            }, 620 + i * 140);
        });
        setTimeout(() => {
          const b = LP.$("#lp-add");
          b.style.opacity = 1;
          LP.pop(b, "Add 24 crews");
        }, 1500);
      });
      await k.go(2300);
      await k.tap("#lp-add", { after: 60 });
      await run(k, () => {
        const b = LP.$("#lp-add");
        b.className = "b ok";
        LP.pop(b, `${LP.icon(LP.I.check, 16)}24 crews added`);
        const n = [...LP.here().querySelectorAll("*")].find((e) => !e.children.length && e.textContent.trim() === "Total Crews");
        const v = [...(n?.parentElement.querySelectorAll("*") ?? [])].find((e) => !e.children.length && e.textContent.trim() === "9");
        if (v) {
          const t0 = performance.now();
          const tick = () => {
            const t = Math.min(1, (performance.now() - t0) / 900);
            v.textContent = Math.round(9 + 24 * (1 - (1 - t) ** 3));
            if (t < 1) requestAnimationFrame(tick);
          };
          tick();
        }
      });
      await k.go(2000);
    }
  },

  /* 5. Drawings, permits and phone numbers, on the project they belong to. */
  files: {
    at: AT,
    async play(k) {
      await stand(k, "projects", {
        set: () => {
          const { icon, I, panel } = LP;
          const f = (n, s, p) => `<div class="r q"><span class="ic">${icon(I.file)}</span><div><b>${n}</b><small>${s}</small></div>${p}</div>`;
          const c = (a, n, s) => `<div class="r q"><span class="av">${a}</span><div><b>${n}</b><small>${s}</small></div><span class="ic" style="border-radius:50%">${icon(I.phone, 16)}</span><span class="ic" style="border-radius:50%">${icon(I.mail, 16)}</span></div>`;
          LP.tab = {
            files: `<small>4 files</small>${f("Level 4 drawings.pdf", "Version 3 · changed yesterday", '<span class="p in">New</span>')}${f("Building permit.pdf", "City of Austin", '<span class="p wa">Ends Jan 15</span>')}${f("Crane plan.pdf", "Added December 12", "")}${f("Contract.pdf", "Only owners and admins see this", '<span class="p">Private</span>')}<div class="r" style="background:none;border:2px dashed var(--rc-line-dashed,#c4c4cc);justify-content:center;color:var(--rc-muted)">${icon(I.up, 16)}Drop a file here</div>`,
            people: `<small>Who to call</small>${c("DW", "Dana Whitfield", "Customer · (512) 555-0187")}${c("RO", "Rosa Ortega", "Architect · (512) 555-0134")}${c("TB", "Tom Becker", "City inspector · (512) 555-0160")}${c("GS", "Greta Stahl", "Steel supplier · (512) 555-0119")}`
          };
          LP.show = (t) => {
            LP.$("#lp-body").innerHTML = LP.tab[t];
            document.querySelectorAll(".mk .seg span").forEach((s) => s.classList.toggle("on", s.dataset.t === t));
            document.querySelectorAll("#lp-body .q").forEach((e, i) => LP.in(e, { y: 14, delay: i * 70 }));
          };
          LP.open = () => {
            panel(
              ".hs-link",
              `<span class="x">${icon(I.x)}</span><small>Project</small><div><h2>Riverside Office Building</h2><p class="m" style="font-size:13.5px;margin-top:4px">123 Riverfront Blvd, Austin, TX 78701</p></div><div class="seg"><span data-t="d">Details</span><span data-t="files" class="on">Files</span><span data-t="people">People</span></div><div class="l" id="lp-body"></div><div class="f"><button class="b is">Done</button></div>`
            );
          };
          const real = LP.here().querySelector(".hs-link");
          const cover = document.createElement("span");
          cover.id = "lp-go";
          const r = real.getBoundingClientRect();
          cover.style.cssText = `position:fixed;left:${r.x}px;top:${r.y}px;width:${r.width}px;height:${r.height}px;z-index:50`;
          cover.onclick = () => {
            cover.remove();
            LP.open();
          };
          document.body.append(cover);
        }
      });
      await k.tap("#lp-go", { after: 80 });
      await run(k, () => LP.show("files"));
      await k.go(1700);
      await k.mouse("#lp-body .q:nth-of-type(2)", 500);
      await run(k, () => LP.pop(document.querySelector("#lp-body .p.wa")));
      await k.go(1100);
      await k.tap('.mk .seg [data-t="people"]', { after: 20 });
      await run(k, () => LP.show("people"));
      await k.go(1200);
      await k.mouse("#lp-body .q .ic", 460);
      await run(k, () => {
        const i = document.querySelector("#lp-body .q .ic");
        i.style.cssText += ";background:var(--rc-ok-solid);color:#fff";
        LP.pop(i);
      });
      await k.go(1700);
    }
  },

  /* 6. This week's plan, copied to the next one. */
  week: {
    at: "2026-12-07T09:12:00",
    data(d) {
      const one = d.jobs[0];
      const names = ["Set the forms", "Tie the rebar", "Pour the deck", "Frame level 4", "Rough-in power", "Hang the doors", "Grade the lot"];
      [0, 0, 1, 2, 3, 3, 4].forEach((n, i) =>
        d.jobs.push({ ...one, id: `lp-${i}`, name: names[i], startDate: `2026-12-${String(7 + n).padStart(2, "0")}`, endDate: `2026-12-${String(7 + n).padStart(2, "0")}`, status: i % 3 ? "Planned" : "Confirmed", percentComplete: 0, projectId: d.projects[i % d.projects.length].id })
      );
    },
    async play(k) {
      await stand(k, "month", {
        down: 560,
        set: () => {
          const c = (d) => LP.here().querySelector(`[data-date="2026-12-${String(d).padStart(2, "0")}"]`);
          LP.cell = c;
          const a = c(6).getBoundingClientRect();
          const grid = c(6).parentElement;
          grid.style.position = "relative";
          const g = grid.getBoundingClientRect(),
            e = c(12).getBoundingClientRect();
          const b = LP.el(`<button id="lp-go" class="lp-b" style="position:absolute;z-index:6;left:${a.x - g.x + 10}px;top:${a.y - g.y + 44}px;height:34px;padding:0 13px;font-size:12.5px;background:var(--rc-field)">${LP.icon(LP.I.copy, 14)}Copy week</button>`);
          grid.append(b);
          const mark = LP.el(`<i id="lp-mark" style="position:absolute;z-index:5;left:${a.x - g.x - 4}px;top:${a.y - g.y - 4}px;width:${e.right - a.x + 8}px;height:${a.height + 8}px;border:2.5px solid var(--rc-accent);border-radius:18px;opacity:0;pointer-events:none"></i>`);
          grid.append(mark);
          LP.down = c(13).getBoundingClientRect().y - a.y;
        }
      });
      await k.tap("#lp-go", { after: 40 });
      await run(k, () => {
        const m = LP.$("#lp-mark");
        m.animate([{ opacity: 0, transform: "scale(.98)" }, { opacity: 1, transform: "none" }], { duration: 260, fill: "forwards", easing: "ease-out" });
        const b = LP.$("#lp-go").getBoundingClientRect();
        const p = LP.el(`<div id="lp-ask" class="mk" style="position:fixed;inset:auto;left:${b.x}px;top:${b.bottom + 10}px;width:304px;z-index:2147483000;border-radius:20px;padding:16px;gap:12px;box-shadow:0 20px 60px rgb(0 0 0/.24),0 0 0 1px var(--rc-line)"><h2 style="font-size:16px">Copy December 7 to 11</h2><div class="seg"><span class="on">Next week</span><span>Pick a week</span></div><small>7 jobs with their crews. Nobody is booked twice.</small><button class="b is" id="lp-do">Copy 7 jobs</button></div>`);
        document.body.append(p);
        LP.in(p, { y: -10, ms: 300 });
      });
      await k.go(1100);
      await k.tap("#lp-do", { after: 60 });
      await run(k, () => {
        LP.$("#lp-ask").animate([{ opacity: 1 }, { opacity: 0, transform: "scale(.97)" }], { duration: 180, fill: "forwards" });
        const m = LP.$("#lp-mark");
        let i = 0;
        for (let d = 7; d <= 11; d++) {
          for (const act of LP.cell(d).querySelectorAll(".sched-act")) {
            const a = act.getBoundingClientRect(),
              copy = act.cloneNode(true),
              to = LP.cell(d + 7);
            to.insertBefore(copy, to.querySelector(".sched-cal-add"));
            const b = copy.getBoundingClientRect();
            to.style.zIndex = 4;
            copy.animate([{ transform: `translate(${a.x - b.x}px,${a.y - b.y}px)`, opacity: 0.2 }, { transform: `translate(${(a.x - b.x) * 0.5}px,${(a.y - b.y) * 0.5 - 8}px) scale(1.04)`, opacity: 1, offset: 0.5 }, { transform: "none", opacity: 1 }], { duration: 680, delay: 120 + i++ * 65, easing: "cubic-bezier(.3,.9,.3,1)", fill: "backwards" });
          }
        }
        m.animate([{ transform: "none", height: m.style.height }, { transform: `translateY(${LP.down}px)`, height: `${LP.cell(14).getBoundingClientRect().height + 8}px` }], { duration: 760, delay: 120, easing: "cubic-bezier(.3,.9,.3,1)", fill: "forwards" });
        setTimeout(() => {
          const t = LP.el(`<div class="lp-toast" style="margin-left:-150px">${LP.icon(LP.I.check, 16)}7 jobs copied to December 14 to 18<u>Undo</u></div>`);
          document.body.append(t);
          LP.in(t, { y: 24 });
          m.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, delay: 700, fill: "forwards" });
        }, 1150);
      });
      await k.mouse({ x: 1190, y: 800 }, 500);
      await k.go(2900);
    }
  },

  /* 7. What BuildFlow may tell you, and how. */
  notify: {
    at: AT,
    async play(k) {
      await stand(k, "schedule", {
        set: () => {
          LP.fill = () => {
            const inner = LP.$(".settings-panel-inner");
            inner.querySelectorAll(".settings-section").forEach((s) => (s.style.display = "none"));
            const rows = [["A job moves", "Yours, or one that waits for it", 0], ["A crew is booked twice", "Right away", 1], ["Weather is coming", "The day before", 0], ["Work is held up", "When a crew reports it", 1], ["Weekly summary", "Mondays at 7 AM", 0]];
            inner.append(
              LP.el(`<div class="mk" id="lp-n" style="position:static;padding:0;background:none;border-radius:0;gap:10px;overflow:visible"><small>Tell me about</small><div class="l">${rows
                .map(([a, b, on], i) => `<div class="r q" id="n${i}"><div><b>${a}</b><small>${b}</small></div><div class="seg" style="flex:none;width:232px;background:var(--rc-control)">${["Email", "Phone", "Off"].map((t, j) => `<span class="${j === on ? "on" : ""}">${t}</span>`).join("")}</div></div>`)
                .join("")}</div><div class="r"><div><b>Quiet hours</b><small>7 PM to 6 AM. Only a crew booked twice comes through.</small></div><span class="sw" id="lp-q"></span></div></div>`)
            );
          };
          LP.set = (i, j) => {
            document.querySelectorAll(`#n${i} .seg span`).forEach((s, n) => s.classList.toggle("on", n === j));
            LP.pop(document.querySelector(`#n${i} .seg .on`));
          };
        }
      });
      await k.tap(k.page.locator('[data-hub="settings"] button, .hs-rail-foot button, [aria-label="Settings"]').first(), { after: 800 });
      await k.tap(k.page.locator(".rc-window button", { hasText: /^Notifications$/ }), { after: 20 });
      await run(k, () => {
        LP.fill();
        document.querySelectorAll("#lp-n .q").forEach((e, i) => LP.in(e, { y: 14, delay: i * 60 }));
      });
      await k.go(1000);
      await k.tap("#n0 .seg span:nth-child(2)", { after: 20 });
      await run(k, () => LP.set(0, 1));
      await k.go(450);
      await k.tap("#n4 .seg span:nth-child(3)", { after: 20 });
      await run(k, () => LP.set(4, 2));
      await k.go(450);
      await k.tap("#lp-q", { after: 20 });
      await run(k, () => LP.$("#lp-q").classList.add("on"));
      await k.go(1600);
    }
  },

  /* 8. Who changed what, and a way back. */
  history: {
    at: AT,
    async play(k) {
      await stand(k, "projects", {
        set: () => {
          const { chip, panel, icon, I } = LP;
          const row = (id, a, t, s, u) => `<div class="r q" id="${id}"><span class="av">${a}</span><div><b>${t}</b><small>${s}</small></div>${u ? `<button class="b" style="height:34px;padding:0 13px;background:var(--rc-card)" id="${id}u">${icon(I.undo, 14)}Undo</button>` : ""}</div>`;
          chip("Completed", "History", "history", "lp-go").onclick = () =>
            panel(
              ".rc-chip.is-main",
              `<span class="x">${icon(I.x)}</span><small>All projects</small><div><h2>History</h2><p class="m" style="font-size:13.5px;margin-top:4px">Who changed what, and when. Kept for a year.</p></div><div class="seg"><span class="on">All</span><span>Schedule</span><span>Crews</span><span>Money</span></div>
              <div class="l" id="lp-list"><small>Today</small>${row("h1", "JL", "Moved Harborview framing", "Jessica Lee, 8:41 AM<br>Jan 4 → Jan 11, so 2 jobs moved too", 1)}${row("h2", "CR", "Posted 3 photos", "Carlos Ramirez, 8:02 AM · Harborview")}${row("h3", "MJ", "Changed the contract value", "Matt Johnson, 7:50 AM<br>$8,400,000 → $8,600,000", 1)}<small>Yesterday</small>${row("h4", "PP", "Signed in on a new phone", "Priya Patel, 5:12 PM")}${row("h5", "MJ", "Invited Sam Patel", "Matt Johnson, 2:30 PM · Member")}</div>`
            );
        }
      });
      await k.tap("#lp-go", { after: 40 });
      await run(k, () => document.querySelectorAll(".mk .q").forEach((e, i) => LP.in(e, { y: 16, delay: 300 + i * 90 })));
      await k.go(2200);
      await k.tap("#h1u", { after: 60 });
      await run(k, () => {
        const h = LP.$("#h1");
        h.style.opacity = 0.55;
        LP.$("#h1u").outerHTML = '<span class="p">Undone</span>';
        const list = LP.$("#lp-list");
        const n = LP.el(`<div class="r" style="background:var(--rc-ok-bg)"><span class="av" style="background:var(--rc-ok-solid);color:#fff">${LP.icon(LP.I.undo, 16)}</span><div><b>You put Harborview back</b><small>Now, 9:12 AM · Jan 4, and the 2 jobs too</small></div></div>`);
        const old = [...list.children].slice(1).map((e) => [e, e.getBoundingClientRect().y]);
        list.children[0].after(n);
        for (const [e, y] of old) e.animate([{ transform: `translateY(${y - e.getBoundingClientRect().y}px)` }, { transform: "none" }], { duration: 420, easing: "cubic-bezier(.22,1,.36,1)" });
        LP.in(n, { y: -14, delay: 120 });
      });
      await k.go(2600);
    }
  },

  /* 9. The switch in Security that does nothing today, working. */
  signin: {
    at: AT,
    async play(k) {
      await stand(k, "schedule", {
        set: () => {
          LP.step = () => {
            const inner = LP.$(".settings-panel-inner");
            inner.querySelectorAll(".settings-section").forEach((s) => (s.style.display = "none"));
            inner.append(
              LP.el(`<div class="mk" id="lp-s" style="position:static;padding:0;background:none;border-radius:0;gap:10px;overflow:visible"><div class="l"><div class="r"><div><b>Two-step sign-in</b><small>A code from your phone, as well as your password.</small></div><span class="sw" id="lp-sw"></span></div><div class="r"><div><b>Password</b><small>Changed 4 months ago</small></div><button class="b" style="height:36px;background:var(--rc-card)">Change</button></div><div class="r"><div><b>Signed in on 3 devices</b><small>This Mac, an iPhone and an iPad</small></div><button class="b" style="height:36px;background:var(--rc-card)">Sign out the others</button></div></div><div id="lp-two"></div></div>`)
            );
          };
          LP.qr = () => {
            let s = 7,
              o = "";
            const n = 25;
            for (let y = 0; y < n; y++)
              for (let x = 0; x < n; x++) {
                const c = (a, b) => x >= a && x < a + 7 && y >= b && y < b + 7;
                const f = c(0, 0) || c(18, 0) || c(0, 18);
                s = (s * 1103515245 + 12345) & 0x7fffffff;
                const u = x % 18 < 7 ? x % 18 : 0,
                  v = y % 18 < 7 ? y % 18 : 0;
                const on = f ? u === 0 || u === 6 || v === 0 || v === 6 || (u > 1 && u < 5 && v > 1 && v < 5) : (s >> 9) % 2;
                if (on) o += `M${x} ${y}h1v1h-1z`;
              }
            return `<svg viewBox="-2 -2 29 29" width="132" height="132" style="background:#fff;border-radius:14px;flex:none"><path d="${o}" fill="#111"/></svg>`;
          };
        }
      });
      await k.tap(k.page.locator('[data-hub="settings"] button, .hs-rail-foot button, [aria-label="Settings"]').first(), { after: 700 });
      const door = k.page.locator(".rc-window button", { hasText: /^Security$/ });
      await k.mouse({ x: 480, y: 560 }, 360);
      await k.reveal(door, 420);
      await k.tap(door, { after: 20 });
      await run(k, () => {
        LP.step();
        document.querySelectorAll("#lp-s .r").forEach((e, i) => LP.in(e, { y: 14, delay: i * 60 }));
      });
      await k.go(900);
      await k.tap("#lp-sw", { after: 20 });
      await run(k, () => {
        const t = LP.$("#lp-two");
        t.innerHTML = `<div class="r" style="gap:18px;padding:16px;align-items:center">${LP.qr()}<div><b style="font-size:15px">Scan this with your phone</b><small>Then type the 6 numbers it shows.</small><div style="display:flex;gap:6px;margin-top:14px" id="lp-c">${"······".replace(/·/g, '<span style="width:38px;height:48px;border-radius:12px;background:var(--rc-card);display:grid;place-items:center;font-size:21px;font-weight:650;border:2px solid transparent"></span>')}</div></div></div>`;
        LP.in(t.firstElementChild, { y: 18 });
      });
      await k.go(1300);
      for (const [i, c] of [..."482913"].entries()) {
        await run(
          k,
          ([n, x]) => {
            const b = LP.$("#lp-c").children[n];
            b.textContent = x;
            b.style.borderColor = "var(--rc-accent)";
            LP.pop(b);
          },
          [i, c]
        );
        await k.go(170);
      }
      await k.go(250);
      await run(k, () => {
        LP.$("#lp-sw").classList.add("on");
        const t = LP.$("#lp-two");
        t.innerHTML = `<div class="r" style="background:var(--rc-ok-bg);padding:16px"><span class="ic" style="border-radius:50%;background:var(--rc-ok-solid);color:#fff">${LP.icon(LP.I.check)}</span><div><b style="color:var(--rc-ok)">Two-step sign-in is on</b><small>Keep your 8 spare codes somewhere safe, in case you lose the phone.</small></div><button class="b" style="height:36px;background:var(--rc-card)">Show codes</button></div>`;
        LP.in(t.firstElementChild, { y: 12 });
      });
      await k.go(1900);
    }
  },

  /* 10. What happens on day 15: an honest page instead of nothing. */
  trial: {
    at: "2027-01-14T08:05:00",
    async play(k) {
      await stand(k, "schedule", {
        lead: 350,
        set: () => {
          LP.price = (y) => {
            for (const [id, m] of [["p1", 20], ["p2", 48]]) {
              const e = LP.$(`#${id}`);
              LP.pop(e, `$${y ? (m === 48 ? "38.40" : m * 0.8) : m}`);
            }
          };
          LP.end = () => {
            const plan = (id, n, p, s, l, on) => `<div class="pl" data-n="${n}" style="flex:1 1 0;min-width:0;background:var(--rc-field);border-radius:22px;padding:20px;display:flex;flex-direction:column;gap:12px;border:2.5px solid ${on ? "var(--rc-accent)" : "transparent"}"><b style="font-size:16px;font-weight:600">${n}</b><div style="display:flex;align-items:baseline;gap:6px;white-space:nowrap"><span id="${id}" style="font-size:36px;font-weight:650;display:inline-block">${p}</span><small>${s}</small></div>${l.map((t) => `<div style="display:flex;gap:8px;font-size:13.5px;color:var(--rc-ink-soft)"><span style="color:var(--rc-ok)">${LP.icon(LP.I.check, 16)}</span>${t}</div>`).join("")}<button class="b${on ? " is" : ""}" style="margin-top:auto;${on ? "" : "background:var(--rc-card)"}" id="${id}b">${on ? "Go on with Pro" : `Choose ${n}`}</button></div>`;
            const o = LP.el(`<div style="position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;background:rgb(0 0 0/.5)"><div class="mk" id="lp-t" style="position:relative;inset:auto;width:860px;height:512px;padding:32px;border-radius:30px;gap:20px"><div style="display:flex;justify-content:space-between;align-items:flex-end"><div><h2 style="font-size:27px">Your 14 days are over</h2><p style="color:var(--rc-muted);margin-top:6px;max-width:440px">Nothing is lost. You can still read everything; pick a plan to change it again.</p></div><div class="seg" style="width:230px"><span class="on" id="lp-m">Monthly</span><span id="lp-y">Yearly −20%</span></div></div><div style="display:flex;gap:14px;height:330px">${plan("p0", "Free", "$0", "", ["Up to 5 people", "The schedule and field updates"], 0)}${plan("p1", "Pro", "$20", "a month each", ["Unlimited jobs", "Reports and baselines", "Calendar links for crews"], 1)}${plan("p2", "Business", "$48", "a month each", ["More than one workspace", "Everything in Pro"], 0)}</div><div style="display:flex;justify-content:space-between;align-items:center"><small style="font-size:13px">Not for you? Download all your data, or delete the workspace.</small><button class="b">Just look around</button></div></div></div>`);
            document.body.append(o);
            o.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260 });
            LP.in(o.firstElementChild, { y: 34, ms: 460 });
            o.querySelectorAll(".pl").forEach((e, i) => LP.in(e, { y: 22, delay: 180 + i * 90 }));
          };
        }
      });
      await run(k, () => LP.end());
      await k.go(1700);
      await k.tap("#lp-y", { after: 20 });
      await run(k, () => {
        LP.$("#lp-m").classList.remove("on");
        LP.$("#lp-y").classList.add("on");
        LP.price(true);
      });
      await k.go(1300);
      await k.tap("#p1b", { after: 60 });
      await run(k, () => {
        const b = LP.$("#p1b");
        LP.pop(b, "Opening the payment page…");
      });
      await k.go(1300);
    }
  }
};
for (const s of Object.values(scenes)) s.mbit ??= 3.2;
