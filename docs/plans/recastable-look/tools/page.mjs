// Puts the plan's page together:  node docs/plans/recastable-look/tools/page.mjs   ->  page/index.html
// The tables come from PLAN.md and WHAT-MOVES-WHERE.md, so page and plan can't say different things.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const HOME = join(import.meta.dirname, "..");
const read = (f) => readFileSync(join(HOME, f), "utf8");
const esc = (s) => s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
const md = (s) =>
  esc(s.replaceAll("\\|", "|"))
    .replace(/\*\*(.+?)\*\*/g, "<b>$1</b>")
    .replace(/`(.+?)`/g, "$1")
    .replace(/\[(.+?)\]\(.+?\)/g, "$1");
const cells = (line) =>
  line
    .trim()
    .slice(1, -1)
    .split(/(?<!\\)\|/)
    .map((c) => c.trim());
const rows = (text) =>
  text
    .split("\n")
    .filter((l) => l.startsWith("|"))
    .slice(2)
    .map(cells);

const plan = read("PLAN.md");
const part = (from, to) => plan.slice(plan.indexOf(from), plan.indexOf(to));
const short = rows(part("## 2. What moves where", "**What has no natural place"))
  .map(([a, b, c]) => `<tr><td>${md(a)}</td><td data-l="Recastable">${md(b)}</td><td data-l="New">${md(c)}</td></tr>`)
  .join("\n");

const full = read("WHAT-MOVES-WHERE.md")
  .split(/^## /m)
  .slice(1)
  .map((area) => {
    const name = area.split("\n")[0];
    const count = rows2(area);
    const body = area
      .split(/^### /m)
      .slice(1)
      .map((sec) => {
        const [title, ...rest] = sec.split("\n");
        const say = rest
          .filter((l) => l.trim() && !l.startsWith("|"))
          .map((l) => `<p class="small">${md(l)}</p>`)
          .join("");
        const tr = rows(sec)
          .map(([a, b, c]) => `<tr><td>${md(a)}</td><td data-l="Words">${md(b)}</td><td data-l="Goes to">${md(c)}</td></tr>`)
          .join("");
        return `<h4>${md(title)}</h4>${say}${tr ? `<table class="stack"><thead><tr><th>What</th><th>Words on screen today</th><th>Where it goes</th></tr></thead><tbody>${tr}</tbody></table>` : ""}`;
      })
      .join("\n");
    return `<details><summary>${md(name)}<span>${count} items</span></summary><div class="body">${body}</div></details>`;
  })
  .join("\n");
function rows2(area) {
  return area
    .split(/^### /m)
    .slice(1)
    .reduce((n, s) => n + rows(s).length, 0);
}

const moves = [
  ["Page change", "120 out, 120 in", 240, "A short fade, nothing slides. Every section."],
  ["Titles", "380 a word", 380, "Each word comes up from under an edge, 35 ms after the one before. Every page."],
  ["Cards arriving", "180", 180, "8 px up, 40 ms apart, the first eight. Every page."],
  ["Sky changes color", "380", 380, "The colors blend from page to page."],
  ["The picture arrives", "420", 420, "From small and 60 px lower. Every page."],
  ["The picture floats", "1,700 each way", 1000, "6 px up and down, endless.", 1],
  ["Stars", "1,700 to 3,200", 1000, "18 of them glow, endless.", 1],
  [
    "The black pill turns",
    "spring",
    600,
    "The ring stands still and the pages roll through it, round and round. Scroll over the pill, click, or use the arrow keys. Rolling past pages opens only the last one."
  ],
  [
    "Both black bars pop in and out",
    "spring",
    600,
    "The small arrow tucks a bar into its edge and leaves a tab. The tab springs it back out, a little too far and back."
  ],
  ["Highlight in a list", "150", 150, "Slides to the open one. Settings."],
  ["Drawer opens", "800", 800, "The page steps back on Recastable's own curve and shows Bookmarks behind it."],
  ["Drawer closes", "510", 510, "The page comes back."],
  ["Panel on the right", "180 in, 120 out", 180, "24 px and a fade. Jobs, notifications, forms."],
  ["Search window", "130 in, 250 out", 250, "From 98%, the page behind it blurs."],
  ["Settings and dialogs", "180 in, 120 out", 180, "12 px up."],
  ["Menus", "150 in, 100 out", 150, "From 96%. All drop-downs."],
  ["Sliding switch", "200", 200, "Light, Dark, System. Week, Month, Quarter. Tabs."],
  ["A pressed button", "80 down, 120 back", 120, "Gets 3% smaller."],
  ["Under the mouse", "100", 100, "Color changes; a card lifts 2 px in 150 ms."],
  ["Sheet on a phone", "220 up, 160 down", 220, "More, a job, notifications."],
  ["While loading", "every 1,500", 1000, "A sheen runs over gray shapes, endless.", 1]
]
  .map(
    ([n, ms, bar, say, loop]) =>
      `<li${loop ? ' class="loop"' : ""}><div class="n">${n}<span>${ms}${/\d/.test(ms) ? " ms" : ""}</span></div><div class="t" aria-hidden="true"><i style="width:${bar / 10}%"></i></div><p>${say}</p></li>`
  )
  .join("\n");

const pictures = [
  ["home", "Home"],
  ["home-panels", "Home, further down"],
  ["bookmarks", "Bookmarks"],
  ["schedule", "Schedule"],
  ["month", "Month"],
  ["kanban", "Kanban"],
  ["gantt", "Gantt Chart"],
  ["projects", "Projects"],
  ["crews", "Crews"],
  ["inventory", "Inventory"],
  ["field", "Field Updates"],
  ["delayIQs", "DelayIQs"],
  ["reports", "Reports"],
  ["timecard", "TimeCard"],
  ["job", "A job, from Kanban"],
  ["new-project", "New Project"],
  ["notifications", "Notifications"],
  ["search", "Search"],
  ["drawer", "Bookmarks drawer"],
  ["settings", "Settings, Preferences"],
  ["settings-people", "Settings, People"],
  ["settings-billing", "Settings, Billing"],
  ["account", "Account menu"],
  ["signin", "Signing in"]
];
const phones = [
  ["phone-home", "Home"],
  ["phone-kanban", "Kanban"],
  ["phone-projects", "Projects"],
  ["phone-more", "More"]
];
const still = ([file, name], where = "") =>
  `<button type="button" data-s="${file}"><img src="stills/${file}-light.jpg" alt="${name}${where} in the new look" loading="lazy">${name}</button>`;

const pick = (title, yes, or, pair) =>
  `<li class="ask"><h3>${title}</h3><dl><div class="pick"><dt>★ Recommended</dt><dd>${yes}</dd></div><div><dt>Or</dt><dd>${or}</dd></div></dl>${pair ? `<div class="pair">${pair.map(([f, c]) => `<figure><img src="picks/${f}.jpg" alt="${c}" loading="lazy"><figcaption>${c}</figcaption></figure>`).join("")}</div>` : ""}</li>`;
const picks = [
  pick(
    "What floats in the sky on Home",
    "A yellow hard hat. Recastable has its animals there; the hat is BuildFlow's own.",
    "BuildFlow's logo, or nothing.",
    [
      ["hat", "★ The hard hat"],
      ["logo", "The logo"]
    ]
  ),
  pick(
    "How big the Settings window is",
    "960 by 680, so tables and plans fit.",
    "Exactly Recastable's 840 by 640. Billing and People get tight.",
    [
      ["window-960", "★ 960 by 680"],
      ["window-840", "840 by 640"]
    ]
  ),
  pick(
    "Light or Dark at first",
    "Everyone keeps what they have now. Before signing in it is Dark, like Recastable.",
    "Dark for everyone at first."
  ),
  pick(
    "Color sets in Preferences",
    "Blue, Red, Green, Yellow stay, in Recastable's blue, crimson, green and bronze.",
    "All seven of Recastable's: also purple, pink and orange."
  ),
  pick("Colors of the trades", "Six of Recastable's colors, shown under Colors and sizes.", "Keep today's."),
  pick(
    "Today's pictures: desk, crane, trucks",
    "Off the pages, but used where a page is still empty, like Recastable does.",
    "Keep them beside the titles, or drop them for good."
  ),
  pick("New job and the big forms", "A panel on the right, so the board stays in view.", "A dialog in the middle, like today."),
  pick("The wide sidebar with names", "It stays as a choice in Preferences, in black.", "Drop it. Recastable only has the narrow bar.", [
    ["rail", "The narrow bar, for everyone at first"],
    ["labeled", "★ The wide one stays as a choice"]
  ]),
  pick("The sky on Home", "Pink, Recastable's first sky.", "Blue.", [
    ["hat", "★ Pink"],
    ["blue", "Blue"]
  ])
].join("\n");

const choice = (title, say) => `<li class="ask"><h3>${title}</h3><p>${say}</p></li>`;
const chose = [
  choice(
    "The list down the side is gone",
    "It was the biggest difference from Home. The black pill turns between Projects and Crews, and between Field Updates and DelayIQs, with how many each holds. The menus of the black bar show the same numbers. Every page is one or two clicks away."
  ),
  choice(
    "A color for each page",
    "Schedule keeps its pink, like Home. The others: Month blue, Kanban amber, Gantt indigo, Projects orange, Crews purple, Inventory bronze, Field Updates green, DelayIQs crimson, Reports yellow, TimeCard magenta, Bookmarks deep blue. All are Recastable's."
  ),
  choice(
    "What the big bar does",
    "On the lists it searches that page. On the four schedule pages it holds the filters, on Reports the period, on TimeCard the week."
  ),
  choice(
    "What the chips are",
    "The page's views with their number in front, like All projects and At risk. The main button is the blue one: Add project, New Activity, Export, Put in today."
  ),
  choice(
    "A shorter opening than Home's",
    "The picture is a little smaller, so the first figures show on a laptop without scrolling. On the Gantt you see the first rows."
  )
].join("\n");

const put = {
  CHOSE: chose,
  SHORT: short,
  FULL: full,
  MOVES: moves,
  STILLS: pictures.map((p) => still(p)).join("\n"),
  PHONES: phones.map((p) => still(p, " on a phone")).join("\n"),
  PICKS: picks
};
let html = read("page/source.html");
for (const [k, v] of Object.entries(put)) html = html.replace(`<!--${k}-->`, () => v);
// one name is written into today's Settings; it has no business on a page that leaves this Mac
html = html.replace(/Liam Santos/g, "(your name)");
writeFileSync(join(HOME, "page/index.html"), html);
console.log("page/index.html", Math.round(html.length / 1024), "KB,", rows2(read("WHAT-MOVES-WHERE.md").replace(/^## /gm, "")), "items");
