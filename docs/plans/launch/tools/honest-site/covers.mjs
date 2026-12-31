// Looks on every public address, at four widths, for a picture that lies over words outside its own card.
//   BASE=http://127.0.0.1:<page> PLAYWRIGHT_FROM=<a package.json beside playwright-core> node docs/plans/launch/tools/honest-site/covers.mjs
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
const { chromium } = createRequire(process.env.PLAYWRIGHT_FROM)("playwright-core");
const b = await chromium.launch({ channel: "chrome" }),
  B = `${process.env.BASE}/`;
const src = readFileSync("client/src/App.tsx", "utf8");
const i = src.indexOf("welcomeRoutes");
const hashes = ["", ...new Set([...src.slice(i, i + 6000).matchAll(/"(#[a-z][a-z0-9-/]*)":/g)].map((m) => m[1]))];
const jobs = [1440, 1024, 768, 390].flatMap((w) => hashes.map((h) => [w, h]));
console.log(hashes.length, "addresses");
const found = new Map();
await Promise.all(
  [1, 2, 3].map(async () => {
    while (jobs.length) {
      const [w, h] = jobs.shift();
      const p = await b.newPage({ viewport: { width: w, height: 900 }, reducedMotion: "reduce" });
      await p.route("**/api/auth/demo", (r) => r.fulfill({ status: 429, contentType: "application/json", body: "{}" }));
      try {
        await p.goto(B + h);
        await p.waitForTimeout(500);
        await p.evaluate(async () => {
          for (let y = 0; y < document.documentElement.scrollHeight; y += 800) {
            scrollTo(0, y);
            await new Promise((r) => setTimeout(r, 40));
          }
        });
        const out = await p.evaluate(() => {
          const clip = (e, r) => {
            for (let a = e.parentElement; a && a !== document.body; a = a.parentElement)
              if (getComputedStyle(a).overflow !== "visible") {
                const c = a.getBoundingClientRect();
                r = {
                  left: Math.max(r.left, c.left),
                  top: Math.max(r.top, c.top),
                  right: Math.min(r.right, c.right),
                  bottom: Math.min(r.bottom, c.bottom)
                };
              }
            return r;
          };
          const words = [...document.querySelectorAll("p,h1,h2,h3,h4,li,a,button,span,strong,summary")].filter(
            (e) => e.checkVisibility() && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())
          );
          const res = [];
          for (const e of document.querySelectorAll("img,video")) {
            const r = clip(e, e.getBoundingClientRect());
            if (r.right - r.left < 120 || r.bottom - r.top < 90) continue;
            const own = e.parentElement.parentElement,
              name = (e.currentSrc || e.src).split("/").pop().slice(0, 30);
            const hit = words.find((x) => {
              if (own.contains(x) || x.closest("header,nav,.cpx-subnav-portal")) return false;
              const q = clip(x, x.getBoundingClientRect());
              return Math.min(q.right, r.right) - Math.max(q.left, r.left) > 4 && Math.min(q.bottom, r.bottom) - Math.max(q.top, r.top) > 4;
            });
            if (hit) res.push(`${name} lies over "${hit.innerText.trim().slice(0, 40)}"`);
          }
          return res;
        });
        for (const o of out) {
          const k = `${w} ${o}`;
          found.set(k, [...(found.get(k) ?? []), h || "/"]);
        }
      } catch (e) {
        console.log("FAILED", w, h, String(e).slice(0, 100));
      }
      await p.close();
    }
  })
);
await b.close();
for (const [k, v] of found) console.log(k, "·", v.slice(0, 4).join(" "), v.length > 4 ? `+${v.length - 4}` : "");
console.log(found.size, "found");
process.exit(found.size ? 1 : 0);
