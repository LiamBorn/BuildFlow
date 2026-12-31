// Makes PLAN.md and the page from the lists in launch.mjs:  node docs/plans/launch/tools/page.mjs   ->  PLAN.md, page/index.html
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { check, dead, decisions, features, fixes, later, link, setup, steps, topics, untrue } from "./launch.mjs";

const HOME = join(import.meta.dirname, "..");
const n = (f) => features.indexOf(f) + 1;
const esc = (s) => s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const from = (src) => [src ?? []].flat().map((k) => link[k]);
const host = (u) => new URL(u).hostname.replace("www.", "");

// ---- the plan in the repository
const md = `# Launch plan for BuildFlow

Private page with the clips: https://claude.ai/artifact/PAGE

Status: a plan. Nothing here is built. The user asked for it on 2026-12-30: new features or topics before going live, what needs to be set up, and what must be added or changed.

This file and the page are made from \`tools/launch.mjs\` by \`tools/page.mjs\`: change that, not this file.

## In short

- The program works. Three things stand between it and launch: some of what it says isn't true, ten outside things need setting up, and eight features (★) are worth adding first.
- The untrue parts are on the public site now, so they go first.
- What takes longest is outside BuildFlow: the lawyer, Google's check, and the text messages.

## The order

${steps.map((s, i) => `${i + 1}. **${s.name}** (${s.who}). ${s.what}`).join("\n")}

## Change first: what isn't true

${untrue.map((u) => `- **${u.name}**${u.live ? " (on the public site, 2026-12-30)" : ""}. ${u.is} ${u.so} **Do:** ${u.fix}${from(u.src).map((l) => ` [Source](${l})`).join("")}`).join("\n")}

### 34 settings that do nothing

Two-factor authentication stands on, with nothing behind it. The rows are in \`client/src/App.tsx\` (SettingsPage: \`selectControl\`, \`actionButton\` and the \`SettingsToggle\`s that only hold page state).

${dead.map(([p, l, w]) => `- **${p}:** ${l.join(", ")}. ${w}.`).join("\n")}

## New features

${features
  .map(
    (f) => `### ${n(f)}. ${f.name}${f.star ? " ★" : ""}

- **Where:** ${f.where}
- **What it does:** ${f.does}
- **Today:** ${f.today}
- **Needs:** ${f.needs}
- **Size:** ${f.size}
- **Clip:** \`videos/${f.id}.mp4\`
`
  )
  .join("\n")}
### Later, without a clip

${later.map(([a, b, c]) => `- **${a}** (${c}). ${b}`).join("\n")}

### Topics the site and the help need

${topics.map(([a, b]) => `- **${a}.** ${b}`).join("\n")}

## Set up

The user makes the accounts and types in the keys. Never see or handle their values.

${setup.map((s, i) => `${i + 1}. **${s.name}** (${s.who}). ${s.what} Wait: ${s.wait}.${from(s.src).map((l) => ` [${host(l)}](${l})`).join("")}`).join("\n")}

## Also change before launch

${fixes.map(([a, l]) => `### ${a}\n\n${l.map((x) => `- ${x}`).join("\n")}`).join("\n\n")}

## The last check

${check.map((c) => `- [ ] ${c}`).join("\n")}

## Decisions

${decisions.map(([q, a, b], i) => `${i + 1}. **${q}** ★ ${a}${b ? ` Or: ${b}` : ""}`).join("\n")}

## Making the clips and the page again

The clips are drawn inside a private copy of the program (\`tools/mock.mjs\` adds the new panels and buttons to the real pages) and are too heavy for git.

1. Start a private copy: its own database and API, and a build of the client served next to it. Never the copy on ports 5173 and 4300.
2. \`SCENES="$PWD/docs/plans/launch/tools/scenes.mjs" VIDEOS="$PWD/docs/plans/launch/videos" STATE=<signed-in state> BASE=<its address> node docs/plans/recastable-look/tools/record.mjs send\` for each of: ${features.map((f) => f.id).join(", ")}. \`--peek\` first shows a few frames.
3. Take a poster from each clip into \`posters/<id>.jpg\`, and pictures of the public pages into \`posters/still-<name>.jpg\`.
4. \`node docs/plans/launch/tools/page.mjs\`, then publish \`page/index.html\` with \`videos/\` and \`posters/\`.
`;
writeFileSync(join(HOME, "PLAN.md"), md.replace("PAGE", process.env.PAGE ?? "HCwsYByhGnnfe4wRthgNNv"));

// ---- the page
const icon = (d) =>
  `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const buttons = `<span class="ctl"><button type="button" class="pp" aria-label="Play"><span class="pl">${icon('<path d="M8 5.5v13l10-6.5z" fill="currentColor"/>')}</span><span class="pa">${icon('<path d="M8.5 5.5v13M15.5 5.5v13"/>')}</span></button><button type="button" class="fs" aria-label="Full screen">${icon('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>')}</button></span>`;
const src = (u) => from(u.src).map((l) => ` <a href="${l}">${host(l)}</a>`).join("");
const wrong = (u) =>
  `<li>${u.pic ? `<img src="posters/still-${u.pic}.jpg" alt="${esc(u.name)} on the public site" width="960" height="540" loading="lazy">` : ""}<div class="hd"><h3>${esc(u.name)}</h3>${u.live ? '<span class="tag er">Online now</span>' : ""}</div><p>${esc(u.is)}</p><p>${esc(u.so)}${src(u)}</p><p class="fix">${esc(u.fix)}</p></li>`;
const feature = (f) => `<li class="mv" id="${f.id}">
<div class="clip"><video src="videos/${f.id}.mp4" poster="posters/${f.id}.jpg" muted loop playsinline preload="none" aria-label="${esc(f.name)}"></video>${buttons}</div>
<div class="tx"><h3>${n(f)}. ${esc(f.name)}</h3><p class="hd"><span class="tag${f.star ? " star" : ""}">${f.star ? "★ Before launch" : "After launch"}</span><span class="wh" style="margin:0">${esc(f.where)}</span></p>
<p>${esc(f.does)}</p>
<dl><div><dt>Today</dt><dd>${esc(f.today)}</dd></div><div><dt>Needs</dt><dd>${esc(f.needs)}</dd></div><div><dt>Work</dt><dd>${f.size}</dd></div></dl></div></li>`;
const put = {
  STEPS: steps.map((s) => `<li><b>${esc(s.name)}</b><span class="wh" style="margin:0">${esc(s.who)}</span><span>${esc(s.what)}</span></li>`).join(""),
  WRONG: untrue.filter((u) => u.pic).map(wrong).join("\n"),
  PLAIN: untrue.filter((u) => !u.pic).map(wrong).join("\n"),
  DEAD: dead.map(([p, l, w]) => `<li><b>${esc(p)}</b><span>${esc(l.join(", "))}</span><small>${esc(w)}</small></li>`).join(""),
  FEATURES: features.map(feature).join("\n"),
  LATER: later.map(([a, b]) => `<li><b>${esc(a)}.</b> ${esc(b)}</li>`).join(""),
  TOPICS: topics.map(([a, b]) => `<li><b>${esc(a)}.</b> ${esc(b)}</li>`).join(""),
  SETUP: setup
    .map((s) => `<li><div class="hd" style="align-content:start"><b>${esc(s.name)}</b><span class="tag${s.who === "You" ? " star" : ""}">${s.who}</span></div><span>${esc(s.what)}</span><small>Wait: ${esc(s.wait)}.${src(s)}</small></li>`)
    .join(""),
  FIXES: fixes.map(([a, l]) => `<div><h3>${esc(a)}</h3><ul>${l.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>`).join(""),
  CHECK: check.map((c) => `<li>${esc(c)}</li>`).join(""),
  DECIDE: decisions.map(([q, a, b]) => `<li><b>${esc(q)}</b><div><p>★ ${esc(a)}</p>${b ? `<p>Or: ${esc(b)}</p>` : ""}</div></li>`).join("")
};
let html = readFileSync(join(HOME, "page/source.html"), "utf8").replaceAll("<!--BUTTONS-->", () => buttons);
for (const [k, v] of Object.entries(put)) html = html.replace(`<!--${k}-->`, () => v);
html = html.replace(/LINK_(\w+)/g, (_, k) => link[k]);
html = html.replace("/*LIST*/", () => JSON.stringify(features.map((f) => ({ id: f.id, name: f.name, star: f.star }))));
writeFileSync(join(HOME, "page/index.html"), html);
const left = html.match(/<!--[A-Z]+-->|LINK_|undefined/g);
console.log(`PLAN.md and page/index.html (${Math.round(html.length / 1024)} KB), ${features.length} features${left ? `, LEFT OPEN: ${left}` : ""}`);
