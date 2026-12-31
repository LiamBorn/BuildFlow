// Makes the picture that shows when somebody shares BuildFlow's address (client/public/og-image.png, 1200 x 630).
//   node docs/plans/launch/tools/honest-site/share.mjs <schedule.png> <out.png>
// <schedule.png> is the "schedule" picture stills.mjs takes. It names no web address and promises nothing.
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";

const HERE = import.meta.dirname;
const [shot, out] = process.argv.slice(2);
const { chromium } = createRequire(process.env.PLAYWRIGHT_FROM ?? join(HERE, "package.json"))(process.env.PLAYWRIGHT ?? "playwright-core");
const file = (path) => `data:image/png;base64,${readFileSync(path).toString("base64")}`;
const html = `<!doctype html><meta charset="utf-8"><style>
  * { margin: 0; box-sizing: border-box; }
  body { width: 1200px; height: 630px; overflow: hidden; position: relative; background: #fcfcfd; color: #08090a;
    font-family: Inter, "SF Pro Display", -apple-system, "Helvetica Neue", sans-serif; -webkit-font-smoothing: antialiased; }
  .brand { position: absolute; left: 64px; top: 52px; display: flex; align-items: center; gap: 14px; font-size: 30px; font-weight: 600; letter-spacing: -0.02em; }
  .brand img { width: 52px; height: 52px; }
  h1 { position: absolute; left: 64px; top: 132px; font-size: 60px; line-height: 1.06; font-weight: 600; letter-spacing: -0.035em; }
  .shot { position: absolute; left: 64px; top: 296px; width: 1200px; border-radius: 14px; border: 1px solid #e6e7ea;
    box-shadow: 0 1px 2px rgba(8, 9, 10, .05), 0 24px 64px rgba(8, 9, 10, .14); display: block; }
</style>
<div class="brand"><img src="${file(join(HERE, "../../../../../client/public/buildflow-logo.png"))}" alt="">BuildFlow</div>
<h1>Scheduling for<br>construction crews.</h1>
<img class="shot" src="${file(resolve(shot))}" alt="">`;
const browser = await chromium.launch({ channel: "chrome", headless: true });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.setContent(html, { waitUntil: "load" });
await page.evaluate(() => Promise.all([...document.images].map((i) => i.decode())));
await page.screenshot({ path: resolve(out) });
await browser.close();
console.log("wrote", out);
