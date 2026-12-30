// Makes PLAN.md and the page from the one list in moves.mjs:  node docs/plans/animations/tools/page.mjs   ->  PLAN.md, page/index.html
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { groups, moves, refs, there } from "./moves.mjs";

const HOME = join(import.meta.dirname, "..");
const n = (m) => moves.indexOf(m) + 1;
const esc = (s) => s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const match = { close: "Close", partly: "Partly", idea: "The idea only" };
const none = "No good example found. My own proposal.";

// ---- the plan in the repository
const row = (m) => {
  const source = m.ref.length
    ? m.ref.map(([k, how, say]) => `[${refs[k][0]}](${refs[k][1]}) (${match[how].toLowerCase()}: ${say})`).join("; ")
    : none;
  return `### ${n(m)}. ${m.name}${m.rec ? " ★" : ""}${m.built ? " (built)" : ""}

- **Where:** ${m.where}
- **What it does:** ${m.does}
- **${m.built ? "Before" : "Today"}:** ${m.today}
- **Numbers:** ${m.how}
- **Details:** ${source}
- **Size and place in the code:** ${m.size}. ${m.code}${m.note ? `\n- **Note:** ${m.note}` : ""}
- **Clip:** \`videos/${m.id}.mp4\`
`;
};
let plan = readFileSync(join(HOME, "tools/plan-source.md"), "utf8");
plan = plan
  .replace("<!--MOVES-->", () =>
    groups
      .map(
        ([id, name, say]) =>
          `## ${name}\n\n${say}\n\n${moves
            .filter((m) => m.group === id)
            .map(row)
            .join("\n")}`
      )
      .join("\n")
  )
  .replace("<!--THERE-->", () => there.map((t) => `- ${t}`).join("\n"))
  .replaceAll("<!--STARS-->", () =>
    moves
      .filter((m) => m.rec)
      .map(n)
      .join(", ")
  );
writeFileSync(join(HOME, "PLAN.md"), plan);

// ---- the page
const icon = (d) =>
  `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const buttons = `<span class="ctl"><button type="button" class="pp" aria-label="Play"><span class="pl">${icon('<path d="M8 5.5v13l10-6.5z" fill="currentColor"/>')}</span><span class="pa">${icon('<path d="M9 6v12M15 6v12"/>')}</span></button><button type="button" class="fs" aria-label="Full screen">${icon('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>')}</button></span>`;
const card = (m) => `<li class="mv" id="${m.id}">
<div class="clip"><video src="videos/${m.id}.mp4" poster="posters/${m.id}.jpg" muted loop playsinline preload="none" aria-label="${esc(m.name)}"></video>${buttons}</div>
<div class="tx"><h3>${n(m)}. ${esc(m.name)}</h3><p class="wh">${esc(m.where)}</p>
<p>${esc(m.does)}</p>
<dl><div><dt>${m.built ? "Before" : "Today"}</dt><dd>${esc(m.today)}</dd></div><div><dt>Time</dt><dd>${esc(m.how)}</dd></div>
<div><dt>From Details</dt><dd>${m.ref.length ? m.ref.map(([k, how, say]) => `<a href="${refs[k][1]}">${refs[k][0]}</a>, ${match[how].toLowerCase()}: ${esc(say)}`).join("<br>") : none}</dd></div>
<div><dt>Work</dt><dd>${m.size}</dd></div></dl>
${m.note ? `<p class="nt">${esc(m.note)}</p>` : ""}
${
  m.built
    ? `<p class="bu">${icon('<path d="M5 12.5l4.6 4.6L19 7.6"/>')}Built: it's in the program</p>`
    : `<label class="pk"><input type="checkbox" id="pick-${m.id}" value="${n(m)}"><span>Build this too</span></label>`
}</div></li>`;
const put = {
  BUTTONS: buttons,
  NAV: groups.map(([id, name]) => `<a href="#${id}">${name}</a>`).join(""),
  GROUPS: groups
    .map(
      ([id, name, say]) =>
        `<section class="band" id="${id}"><div class="in"><div><h2>${name}</h2><p class="lead">${say}</p></div><ul class="mvs">${moves
          .filter((m) => m.group === id)
          .map(card)
          .join("\n")}</ul></div></section>`
    )
    .join("\n"),
  THERE: there.map((t) => `<li>${esc(t)}</li>`).join("")
};
let html = readFileSync(join(HOME, "page/source.html"), "utf8");
for (const [k, v] of Object.entries(put)) html = html.replace(`<!--${k}-->`, () => v);
html = html.replace("/*LIST*/", () => JSON.stringify(moves.map((m) => ({ id: m.id, name: m.name, rec: m.rec, built: !!m.built }))));
writeFileSync(join(HOME, "page/index.html"), html);
console.log(
  `PLAN.md and page/index.html (${Math.round(html.length / 1024)} KB), ${moves.length} movements, ${moves.filter((m) => m.built).length} built`
);
