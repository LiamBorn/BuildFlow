# BuildFlow in Recastable's look: the plan

28 December 2026. Branch `claude/recastable-redesign-fca6ef`, cut from `claude/remove-ai-fix-clipped-text-247c17` at `1c42623`. **It is built and switched on** (steps 1 to 11 of section 5) on this branch, after your yes on 29 December 2026. On 30 December every section got an opening like Home's (section 11), and every page but Home took on Month's design (section 12). Left: step 12, clearing out the old style files.

**With the videos, as a private page:** https://claude.ai/artifact/HZv5uP9DthJfLnAnVuxR4N

**Wanted:** BuildFlow looks, moves and is laid out like your own program Recastable: its colors, its animations, its layout. BuildFlow keeps its name, its logo, its words and everything it shows.

**How this was made:** the videos are not drawings. They show the real program with its demo workspace, with new style files on top. What moves in them already moves in code.

**Not part of this:** the front page and its sub-pages (hidden at the moment), and the AI, which is out of the program for now (its place is in section 6).

## 1. The videos

60 frames a second, in `videos/`. They are on the plan page and in this folder, but not in git: they can be made again (section 9). The same goes for the pictures.

| File | Shows |
|---|---|
| `sections` | A walk through every section, each with its own sky and picture |
| `compare` | Today and new on the same screen, with a line that slides across: Home, Schedule, Month, Kanban, Projects, Reports |
| `dashboard` | Home from top to bottom, the panels, Customize |
| `schedule` | Schedule, Month and Kanban, and a card dragged to another column |
| `gantt` | The Gantt: a week, a month, a job in the panel at the right |
| `lists` | Projects, Crews, Inventory, and the form for a crew |
| `field` | Field Updates and DelayIQs |
| `reports` | Reports and TimeCard |
| `windows` | The Bookmarks drawer, notifications, search, a job, a dialog |
| `settings` | The Settings window, Light to Dark, the Labeled sidebar |
| `dark` | A walk through everything in Dark |
| `phone` | A phone: tabs, the More sheet, a job, notifications |
| `tablet` | A tablet, upright |
| `signin` | Signing in and creating an account |

## 2. What moves where

The short version. The full list has 1,231 lines, one per item, with the words on screen: [WHAT-MOVES-WHERE.md](WHAT-MOVES-WHERE.md).

| BuildFlow today | In Recastable it is like | New |
|---|---|---|
| Top bar | Round buttons over the page | The bar is gone. Bookmarks at the top left; Upgrade, Confirm email and the bell at the top right |
| Icon sidebar | The black rail | Black rail, 72 px, a picture with its name under it: Home, Search, Schedule, Operations, Resources, Field, Reporting, TimeCard, Updates (section 13; Bookmarks until 30 December). Settings and your account at the bottom |
| Labeled sidebar | (Recastable has none) | Stays as a choice in Settings: the same black, wider, with names and groups |
| Dashboard banner | The start screen: a sky, a creature, a greeting, the prompt box | A pink sky with a yellow hard hat, "Good morning, Matt", a big search box, and numbered chips for the first four Quick Actions |
| Dashboard panels (all 13) | Cards | The same board under the sky. Move, resize, Customize, + and Reset layout stay |
| Schedule, Month, Kanban, Gantt | The four skills in the black pill | A black pill in the right edge switches between the four. Each opens like Home, with its own sky and picture: a pink blueprint, a blue calendar, amber cards, an indigo tape measure |
| Projects, Crews, Inventory, Field Updates, DelayIQs, Reports, TimeCard | Library pages with a list down the side | Each opens like Home: its own sky and picture, the page's search as the big box, its views as the numbered chips. The pill turns between Projects and Crews and between Field Updates and DelayIQs. No list down the side. The pages keep their cards, filters and tables |
| Search and ⌘K | The search window over a blurred page | The same window, from the rail, from the big box on Home and with ⌘K |
| Bookmarks menu | The drawer behind the page | The page steps back and the list lies behind it |
| Notifications, a job, New job, Add a section | The panel on the right | A panel at the right, 352 px. The page makes room, so you still see the board |
| New Project, Edit Crew, Add item, Log DelayIQ | The panel on the right | A wider panel at the right, 440 px |
| Import, delete, "are you sure" | Dialogs | A dialog in the middle |
| Preferences (the gear) | A page of the Settings window | At the top of Settings, Preferences |
| Settings (a page of its own) | The Settings window | A window over the page you are on, with the same groups and all sections |
| Meetings | Card; panel on the right | The same card on Home, a meeting opens in the panel |
| Workspace switcher | The menu in the top row | A pill in the top row of Home |
| Give feedback | A tab in the black edge | Black tab at the right edge of Home. Phone: a line in More |
| Sign in, sign up, setup | The login page | Two rounded pages in a black frame: the form left, a pink sky with a picture of the program right |
| Tutorial, What's new, update card | Popover, dialog | Same steps and words, new look. The tutorial's arrows are pointed at the new places in step 9 |
| Phone | Bottom tabs, sheets | Five tabs: Home, Schedule, Search, Field, More. More opens a sheet with everything else. Panels come up as sheets |

**What has no natural place, or goes.** Nothing you can read or use is lost. These are decoration, and one link:

| Goes | Instead |
|---|---|
| The soft moving background and the glow under the mouse | The skies |
| The pictures beside the titles (desk with plant, crane, trucks and so on) | Nothing on the pages; pick 6 |
| Cards that tilt under the mouse | They lift by 2 px, like in Recastable |
| The small arrow at the end of a notification, the line in the top bar | The whole row lights up |
| "Full settings" in Preferences | You are already in Settings |

## 3. Colors, sizes, type

Every number is Recastable's own, from `web/app/globals.css`, `web/lib/theme-colors.ts` and the parts in `web/components/`.

### Colors

| Name | Dark | Light | For |
|---|---|---|---|
| Frame | `#0b0b0c` | `#0b0b0c` | rail, pill, the edge around the page. Stays black in Light |
| Page | `#181818` | `#ffffff` | behind everything |
| Card | `#1e1e1e` | `#f5f5f6` | cards, columns, tables |
| Window | `#28282b` | `#ffffff` | menus, dialogs, Settings, panels |
| Field | `#323232` | `#f0f0f2` | fields, chips, gray buttons |
| Control | `#404344` | `#e4e4e7` | the picked part of a switch |
| Line | `#333433` | `#e4e4e7` | between rows |
| Text | `#f2f2f2` | `#18181b` | |
| Softer text | `#d0d0d0` | `#3f3f46` | |
| Small text | `#9b9b9b` | `#5c5c64` | |
| Accent | `#0064d2` | `#0064d2` | main buttons, switches |
| Accent, mouse over it | `#0a70de` | `#0057b7` | |
| Link | `#47a8fd` | `#0060c9` | |
| Picked row | `#16324f` | `#dbe9fb` | |

Skies: `#ff6f97` pink (Home, Schedule), `#63bffe` blue (Month), `#ffbc62` amber (Kanban), `#7b86ff` indigo (Gantt). They are the skies of Recastable's four skills. The other pages take the theme colors Recastable offers in its Settings, the yellow of its start screen's glow, and its own blue: `#ffa15e` orange (Projects), `#b79dff` purple (Crews), `#e2b77c` bronze (Inventory), `#5ddc8b` green (Field Updates), `#f0517a` crimson (DelayIQs), `#ffc95a` yellow (Reports), `#ff85bd` magenta (TimeCard), `#1892fc` deep blue (Bookmarks).

### Colors that mean something

| Meaning in BuildFlow | Dark (text on ground) | Light | From |
|---|---|---|---|
| Good: Confirmed, On Site, Complete, On Track, Available | `#7ee2a4` on `#17291f` | `#137a3c` on `#e3f5e9` | Recastable's good |
| Careful: Ready to Start, Monitor, Limited, weather Watch | `#f5c46b` on `#33281a` | `#8a5a00` on `#fbf0d7` | Recastable's careful |
| Bad: DelayIQed, At Risk, double-booked, past due | `#ff9a9a` on `#361c1e` | `#b42318` on `#fde8e7` | Recastable's bad |
| In progress: In Progress, On Job | `#47a8fd` on blue | `#0060c9` on pale blue | Recastable's accent |
| Information: Ready, milestones | `#a4acff` on `#23253f` | `#4352e3` on `#e9ebfd` | My proposal: its Animate sky |
| Material and deliveries | `#ffa15e` on `#3a2210` | `#a63a0b` on pale orange | My proposal: its Orange theme |

Trades (my proposal, all from Recastable's theme colors): Concrete gray `#9b9b9b` / `#71717a`, Framing orange `#f2802f` / `#c2410c`, MEP blue `#1892fc` / `#0064d2`, Finishes green `#35b968` / `#13773a`, Site Work bronze `#c99a5c` / `#86653a`, Inspections purple `#a47cf7` / `#7c3aed`. A color never stands alone: the word or a dot with a name is always beside it, like today.

**Can it be read?** Every section was measured in Dark and Light at six window sizes: text has at least 4.5 to 1. Icons, bars, dots and boxes have at least 3 to 1, with one exception taken from Recastable: a switch that is off is a quiet gray, and its white knob is what you see. One of Recastable's colors was changed for this: its blue link `#1892fc` is only 4.0 to 1 on a gray field, so there it is `#47a8fd`. In Light, the pink words of the greeting are a little darker than Recastable's (`82%` of `#c0164e`), because yours stand on the sky itself.

### Sizes

| | |
|---|---|
| Font | Inter, like Recastable. The other fonts in Preferences stay |
| Text | 15/22; small 13/18. Recastable has nothing under 12; BuildFlow's smallest labels are 10.5 to 11.5 in the model, like today, and go up to 12 in step 3 |
| Table rows | 52 high (before 57). On a 1440 × 900 screen you see 4 rows in Projects, Crews and Inventory under the opening (before the redesign 3, 3 and 4) |
| Titles | page 34/40 bold; card 18/24; Settings 20/28 |
| Corners | page 20, cards 16, Settings and sheets 24, menus 16, buttons fully round |
| Buttons | 32, 36 or 44 high; at the top 36, on the phone 40 |
| Rail | 72 wide; panel at the right 352; forms 440 |
| Settings window | 960 × 680 (pick 2) |
| Search window | 560 wide, corners 20 |
| Bottom tabs | 52 high |
| Switch | 40 × 24 |
| How a page opens | picture 218 × 168 (Home 260 × 200), title 34/40, box 56 high and 680 wide (the Schedule pages' filters 900), chips 38. The figures start at 460 to 480 px |
| Steps | panel beside the page from 1280 px, below that on top of it; phone below 768 px |

## 4. Every movement

"Out" is `cubic-bezier(.2,0,0,1)`, "in" `(.4,0,1,1)`, "move" `(.2,0,.2,1)`, "sine" `(.37,0,.63,1)`. ms are thousandths of a second.

| Movement | Numbers | Where in BuildFlow |
|---|---|---|
| Page change | old out 120, new in 120 ms, no sliding | every section |
| Titles | each word up from under an edge, 105%, 380 ms, 35 ms apart | every page |
| Chips | 8 px up, 240 ms, 45 ms apart, after 260 ms | every page |
| Cards | rise 8 px, 180 ms, 40 ms apart, the first eight | every page |
| Sky | colors blend 380 ms, sine | from page to page |
| Stars | 18, each 1.7 to 3.2 s, endless | every sky |
| The picture arrives | from 35% and 60 px lower, 420 ms `(.22,1,.36,1)` | every page |
| The picture floats | 6 px up and down, 1700 ms each way, endless | every page |
| Black pill | springs: turning .84/10.8, opening .7/16 and .46/9.6. The picked one 20% bigger. The ring stands still and the pages roll through it, round and round: a wheel notch over the pill is one page, then 250 ms rest. The list turns at once; the page opens when the wheel has rested 380 ms, so rolling past three opens only the last. A click and the arrow keys open it straight away. With two pages the other one stands above and below | Schedule, Operations, Field |
| Both black bars pop in and out | the same springs, opening .7/16 and .46/9.6. In: the names fade in 120 ms, the height draws in to 64 px in 260, then the width to 30 px, done after 320. A small tab stays, level on both sides, with a dot in the page's color. Out: the width springs first, then the height, a little too far and back. The page glides along to its new middle. The left bar also pops out once when the program opens | rail, wide sidebar, pill |
| Rail picture | 108% under the mouse 120 ms, 94% pressed 160 ms, the light behind it 200 ms | rail |
| Highlight in a list | slides to the open one, 150 ms, move | Settings |
| Drawer | page steps back in 800 ms on Recastable's own spring curve, back in 510 ms `(.17,.84,.44,1)`; 16 px gap, 40% shade; the list comes from 80 px left in 940 ms | Bookmarks |
| Panel at the right | 24 px and a fade, in 180, out 120 ms | notifications, jobs, forms |
| Search window | in 130 after 50 ms, from 98%; out 250 ms; the page blurs by 12 px | search, ⌘K |
| Settings, dialogs | 12 px up in 180 ms; out 6 px in 120 ms; shade 120 ms | Settings, Import, confirms |
| Menu | from 96% in 150 ms, out 100 ms | all drop-downs, rail menus, account |
| Tip | 150 in, 100 ms out | all tips |
| Sliding switch | 200 ms, move | tabs, Light/Dark/System, Week/Month/Quarter |
| Switch | knob 150 ms | everywhere |
| Pressed button | 97%, 80 ms down, 120 ms back | everywhere |
| Under the mouse | color 100 ms; a card lifts 2 px in 150 ms | everywhere |
| Dragged card | follows the mouse, its place stays open with dashes | Kanban, Month, Gantt, board |
| New count | from .8 over 1.08, 250 ms | notifications |
| Loading | a sheen every 1.5 s | gray shapes while a page loads |
| Sheet on a phone | up 220 ms, down 160 ms | More, panels |
| Rolling numbers | each digit rolls 420 ms, 40 ms apart | the big numbers |

**Less motion.** If your Mac or phone asks for less motion, everything jumps to its end in 1 ms, and the stars, the hat and the sheen stand still.

### What can't be copied exactly

| In Recastable | Why not | Closest |
|---|---|---|
| The animals in the sky | They are Recastable's own faces | A yellow hard hat, drawn for BuildFlow after the one it already uses (pick 1) |
| Movements made with GSAP | BuildFlow doesn't have that package and doesn't need it | The browser's own animations and the package BuildFlow already has (framer-motion), with the same numbers |
| Page change by the browser (View Transitions) | BuildFlow already has its own page change, and I keep it so nothing breaks around it | The same fade with the same times |
| Titles and boards on the sky | Recastable's screens are short, yours scroll | The sky scrolls away with the page, and what passes under the round buttons melts away |
| The video editor, projects, chats | BuildFlow has none of this | Left out |

## 5. How it gets built

**Done: steps 1 to 11, and every section opened like Home (asked for on 29 December).** Left: 12 (clear out).

The model already holds most of it: `client/src/look/` (about 6,300 lines) and small hooks in five files. Building means making it the real look, not a coat on top. **No new packages.** Inter comes from Google Fonts, like today.

After every step the program works, all tests run, and you get pictures.

| Step | What | Checked with |
|---|---|---|
| 1. Take in the other chat's work | Its later fixes (`cf5df81`, `36879f7`, `2df7ecf`, `75435ca`: sign-up, owner's pages, front page). **I ask you before I merge.** They touch the same `App.tsx`; a dry run on 29 December found no clash | all tests, every section by eye |
| 2. Switch into the program | The small part that puts today's styles under the new ones moves from my launcher into `vite.config.ts`. The switch stays off | today's look pixel for pixel the same |
| 3. Colors, type, parts | tokens, buttons, fields, chips, tables, menus, tips | contrast of every pair, Dark and Light, all color sets |
| 4. Frame | rail, both sidebars, round buttons, pill, skies, page change, rolling numbers | six window sizes, keyboard, less motion |
| 5. Home and Bookmarks | sky, greeting, search, all 13 panels, drawer | every line of the full list, drag, resize, reset |
| 6. Schedule, Month, Kanban, Gantt | with the panels for jobs | dragging, linking, exporting, printing, undo |
| 7. Lists, Field, Reports, TimeCard | with the forms, Owner's and Member's TimeCard | every table, filter and form |
| 8. Settings, windows, search, notifications | with Preferences inside Settings | every setting saves like before |
| 9. Getting in | sign in, sign up, setup, emailed links, tutorial | every step once with a test account |
| 10. Phone and tablet | tabs, sheets, touch sizes | 390, 768 and 1024 px |
| 11. Switch on | the new look becomes the normal one, after your yes. Its styles are now part of the program's one style file | everything once more |
| 12. Clear out | the old style files go, one section at a time | today 73 files, 2.3 MB before packing; the size before and after |

Steps 5 to 9 can come in any order. If you want to use it early, the switch can go on after step 8.

**Going back** is one line until step 12: `ON_FOR_EVERYONE` in `client/src/look/switch.ts`. One browser can go back by itself with `?look=off` behind the address, and return with `?look=recastable`.

### The tests that guard today's design

| Test | What happens to it |
|---|---|
| `client-desk-skin` | Describes today's look rule by rule (56 checks). Stays as it is until step 12, because it reads the old style files. Its checks then move to a new `look` test with the new numbers, or go with the style they describe. What it says about behavior (focus ring, status colors on their washes, scaling) moves over |
| `popups-design`, `pages-design` | Same: today's periwinkle and pastel discs. New versions say: panels, dialogs and menus use Recastable's colors in both modes, every page has its title and buttons above the figures |
| `design-language` | Stays, with new numbers: every text color holds 4.5 to 1 on every ground, trades can't be mistaken for a status, focus is visible. The new sheets join the list it reads |
| `motion-language`, `page-openings` | Stay. The program's motion names (`--bfm-…`) are kept and only get Recastable's numbers. The rule "no number written by hand" also covers the new sheets |
| `css-integrity` | Stays and also reads the new sheets: every name exists, every animation exists |
| `dark-mode-gaps` | Stays; its four checks point at the new Dark |

New tests, all written: `look-switch` (on for everyone; off changes nothing), `look-frame` (every page opens like Home with a sky and a picture of its own; every page is reachable from the rail, its section's pill and on the phone, with its title above its figures), `look-home`, `look-settings` (no setting is missing from the window), `look-design` (contrast in both modes and all four color sets, trades, focus, one list of colors, one list of timings, less motion stops everything).

The whole suite runs in both looks: `npx vitest run` for the new one and `VITE_LOOK=off npx vitest run` for the one before. Six tests describe only today's layout and are skipped with the look on; their new versions are in `look-home` and `look-frame`.

## 6. Where the AI could come back

- The big box on Home is made for it. In Recastable that is where you talk to the AI. Today it opens the search; later one box can do both.
- An answer would open like a Recastable chat, on its own page, with the hat docked at the top.
- "Ask about this job" would be a button in the panel at the right.

Nothing of this is in the model.

## 7. Risks

| Risk | What I do about it |
|---|---|
| `App.tsx` is 27,000 lines and the other chat changes it too | Step 1 first, then only one chat works on it |
| 73 old style files with strong rules | They stay under the new ones until step 12, then go one by one |
| The Kanban crashed once when a card was dropped exactly on another ("Maximum update depth exceeded"). Also in today's look, and not again in 16 tries | A separate fix, before step 6 |
| Wide tables (up to 1,900 px) | They scroll sideways inside their card and melt at the edge, like today |
| Small labels. The smallest text is 10.5 to 11.5 px, the same as today; Recastable never goes under 12 | Step 3 brings them up to 12, and every section is checked again for cut text |
| Old browsers | Skies, melting edges and the drawer's curve need a browser from about 2024 on. Older ones show the page without them, everything still works |

## 8. Your picks

You took all nine recommended ones on 29 December 2026. ★ is what got built.

| | ★ Recommended | Or |
|---|---|---|
| 1. In the sky on Home | ★ A yellow hard hat | BuildFlow's logo, or nothing |
| 2. Settings window | ★ 960 × 680, so tables and plans fit | Exactly Recastable's 840 × 640; Billing and People get tight |
| 3. First look | ★ Everyone keeps their own Light or Dark. Before sign-in: Dark, like Recastable | Dark for everyone at first |
| 4. Colors in Preferences | ★ Default = Recastable's blue, Red = its crimson, Green = its green, Yellow = its bronze | Offer all seven of Recastable's: also purple, pink and orange |
| 5. Trade colors | ★ As in section 3, six of Recastable's colors | Keep today's |
| 6. Today's pictures (desk, crane, trucks) | ★ Off the pages, but used where a page is empty, like Recastable does | Keep them beside the titles, or drop them |
| 7. New job and the big forms | ★ Panel at the right, the board stays in view | Dialog in the middle, like today |
| 8. Labeled sidebar | ★ Keep it as a choice, in black | Drop it. Recastable only has the rail |
| 9. Home's sky | ★ Pink, Recastable's first sky | Blue |

## 9. Make the videos again

Needs Chrome and an installed Playwright (Recastable has one).

```bash
node docs/plans/recastable-look/tools/serve.mjs --port 5200 --api 4320
```

starts the page; it needs an API of its own on 4320 with a demo database. Then, for one video:

```bash
WORK=/tmp/look PLAYWRIGHT_FROM=~/UIProgram/package.json node docs/plans/recastable-look/tools/record.mjs dashboard
```

`tools/stills.mjs` takes the pictures of every section in Light and Dark, and `tools/page.mjs` builds the plan page from `page/source.html` and the full list.

To look around yourself, open `http://localhost:5200/?look=recastable`. `?look=off` turns it off again.

## 10. What was checked, and what wasn't

Checked on 29 December 2026 on the finished build, in Chrome on this Mac, with the demo workspace and test accounts.

| What | Result |
|---|---|
| Text contrast, every section, Light and Dark, in all four color sets | No text under 4.5:1 |
| Cut text and sideways scrolling, 390, 768, 1024, 1280, 1470 and 1920 px wide | None. The Gantt, wide tables and rows of tabs scroll inside their own box |
| Touch screens | Links, row buttons, sort headings and lists are at least 40 px high |
| Every form and window | Opened, filled in, saved and closed by hand, on a computer and a phone |
| Settings | The same 14 sections and every control; each Save sends the same as today |
| Setup, all 15 steps of the tour, invite, confirm, sign in, forgotten password | Walked through with test accounts at 390, 768, 1024 and 1470 px |
| TimeCard | As a Member and as an Owner: put in, refuse an overlap, remove, approve, reopen, export |
| Keyboard | Panels take the focus and give it back; Escape closes; arrow keys turn the Schedule pages |
| Less motion switched on | Every movement ends at once |
| A workspace with 400 jobs, 120 projects and 120 crews (Home and the ten pages that list them) | Each opens and scrolls without a stutter |
| Opening a page | As quick as today |
| Printing the crews' week | A page of its own, the same as today |
| Today's look with the switch off: 14 screens in Light, Dark and on a phone | The same picture. At most 15 of 1.35 million pixels differ |
| The front page and its 41 sub-pages at 1280 px wide, with the switch on | Keep their own look: the same picture, apart from faint scaling noise inside photos and logos |
| Client tests after switching on, new look | 1,180 of 1,188 pass, 6 skipped (they describe only the look before), 2 fail |
| Client tests after switching on, the look before (`VITE_LOOK=off`) | 1,186 of 1,188 pass, 2 fail |
| Types, lint, style, production build | No errors. Since step 11 the new styles are part of the one style file: 1.46 MB before, 1.59 MB now (230 KB packed), until step 12 takes the old ones out |
| After switching on: a browser that never chose a look, on the built program | All 14 pages wear it; sign-up and emailed links too; the front page and its sub-pages don't. `?look=off` goes back and `?look=recastable` returns |

The 2 failing tests are the same in both looks, and failed before this work (below). The server was not changed.

Checked on 30 December 2026, after the sections' openings and the two black bars:

| What | Result |
|---|---|
| Client tests, new look, after the last change | 1,198 of 1,204 pass, 6 skipped (they describe only the look before), none fail |
| Client tests, the look before (`VITE_LOOK=off`), after the last change | All 1,204 pass |
| The look before, 12 pages | The same words and parts as before the left bar was changed |
| The wheel over the black pill, real wheel events, finished build | One page a notch, both ways, round and round, in all three sections. The ring stays put. The list is never more than 1.3 px off Recastable's spring, 95% there in 350 ms (Recastable 340). Longest gap between two pictures while it turns: 18 to 21 ms, once 42; the Gantt's own opening afterwards has one of 180 |
| Round the wheel | A flick of 70 events passes one page every 250 ms and opens only the last. Right beside the pill the Kanban and the Projects table scroll as always. Leaving through the left bar or ⌘K drops the page that was still waiting |
| The two bars popping in and out | By mouse, by keyboard and pressed again half way; the focus goes to the arrow that is left; with less motion at once. Home, Projects and Gantt: it starts within 0.1 s and runs at 60 pictures a second with one slower one |
| The left bar tucked in, 13 pages at 768, 1024, 1280 and 1440 px | Its tab covers no word and no button, nothing scrolls sideways |

**Not checked:** Safari and Firefox, a real phone or tablet (only their sizes in Chrome), and a screen reader.

**Seen on the way, not part of this** (none of it is changed):

- Settings and TimeCard's sample approvals show "Liam Santos" for every user, because the name is written into the code. In the videos and pictures it is covered with the demo name.
- The font picked in Preferences is lost after a reload.
- Buttons that do nothing today: "Statement of compliance" and "Generate WH-347" in TimeCard, the buttons on the plan cards in Billing, and most switches in Settings save but change nothing.
- A Kanban drop crashed once (section 7).
- The old style files hold 255 rules that start with `body:has(…)`. Each time anything is added to the page the browser checks them all: 20 ms on DelayIQs, 1 ms without them (8 ms in the look before). It is why DelayIQs takes 0.6 s the first time it opens. They go in step 12, or get a class instead.
- On a developer's copy only: reloading while on Projects can keep the loading picture up, because two overlapping requests for the data cancel each other and it asks again without end. Also with the look before; not on the finished build.
- Two client tests already failed before this work, at `1c42623`: `client-desk-skin`, "gives the right panels a dark mode", and `motion-language`, "lets the wheel out of every in-page region" (it points at the front page's own menu).
- One server test has 24 December 2026 written into it and fails since that day: `permissions`, "moves a phase's finish in the workspace that asked". `desktop-inbox-live` failed once and passed the second time.

## 11. Every section opens like Home

Asked for on 29 December 2026: "Also redesign the other categories to match the same design as the 'Home'". Built on 30 December, and in the user's copy since that evening.

**Changed by section 12:** the skies in this table are no longer used; every page but Home has Month's blue. The pictures, bars and chips are as below, with the filters now in the big bar too.

| Page | Sky | Picture | The big bar | The blue chip | The other chips |
|---|---|---|---|---|---|
| Schedule | pink | blueprint | the filters | New Activity | Month, Gantt Chart, Kanban (keys 1 to 3), Export |
| Month | blue | calendar | the filters | New job | the same three, Schedule |
| Kanban | amber | cards | the filters | New Activity | the same three, Schedule |
| Gantt Chart | indigo | tape measure | the filters | New Activity | the same three, Schedule, Today, Export |
| Projects | orange | tower and crane | search | Add project | All projects, Active, At risk, Completed, Import schedule |
| Crews | purple | safety vest | search | Add Crew | All crews, Available, On job, Overbooked |
| Inventory | bronze | toolbox | search | Add item | All items, Equipment, Materials, Needs attention |
| Field Updates | green | radio | search | Add Field Update | All updates, On site, Ready to start, DelayIQed, Complete |
| DelayIQs | crimson | cone | search | Log DelayIQ | All delayIQs, Open, Monitoring, Resolved |
| Reports | yellow | chart | the period | Export | the three charts further down |
| TimeCard, Owner | magenta | clock | the week | Export | the eight sections |
| TimeCard, Member | magenta | clock | the days of the week | Put in today | Put in time, History, Export |
| Bookmarks (gone since section 13) | deep blue | star | find a page | Star a page | All pages and the seven groups |

**Chosen without asking**

- The list down the side is gone; it was the biggest difference from Home. The black pill turns between Projects and Crews, and between Field Updates and DelayIQs, with their counts. The menus of the black rail show the same counts, and on a phone the row of names at the top. Every page is one or two clicks away.
- The bar at the left has the pill's own small arrow under the logo, always there, where it used to show only under the mouse. Tucked in, it leaves the same tab as the pill. The choice is kept on the device, as before. `⌘\` still does it for the wide sidebar.
- Search and Settings stay windows.
- The opening is shorter than Home's (picture 218 × 168), so the figures show at 1440 × 900 without scrolling.
- The second half of a title says something about the page: "Projects, 2 active", "Inventory, 3 need attention".

**How it is made.** `client/src/look/sections.tsx` says which sky and picture a page has, and which pages a pill turns between. `tuck.ts` holds how a black bar pops in and out, once, for `Pill.tsx` and `Rail.tsx`. `Hero.tsx` holds one opening; Home and the sections both use it. The styles are in `openings.css`, the pictures in `client/public/look/`. With `?look=off` nothing changes.

## 12. Every page but Home matches Month

Asked for on 30 December 2026: look at how Month is designed and give all other categories and pages the same colors, layout, style and way of working. "Do everything except the 'Home' page."

| Part of Month | On every other page |
|---|---|
| The blue sky | The same sky, title color and blue circles in the black pill. Each page keeps its own picture |
| Filters in the big bar | Projects, Crews, Inventory, Field Updates and DelayIQs: search and filters in one bar. The ones in use are lit, and one button clears them |
| Four gray tiles with a round mark | The figures on top of every page |
| The gray card with the date stamp, the title and what it shows | Every list, board and chart. The stamp says the date, or what the list holds and how many: "Projects 7" |
| Prev, the month, Next | Prev, the page, Next. The order of a list is a button beside it |
| White day tiles | Rows of a list, cards, days, charts and figures are white tiles on the gray card |
| Press a day anywhere | Press a row anywhere: it opens what its name opens. A tick, a link or selected text does not |
| The colors explained under the card, Export at the right | The same foot under every list and board |

**Chosen without asking**

- Where a list was too wide for tiles, two facts share a column, one above the other: target and forecast, type and contract. On Projects the place and the address stand under the name. No fact is gone.
- The Gantt, the Kanban and wide lists still scroll inside their own card on a small screen.
- Settings stays a window, and the panels at the right stay as they were.

**How it is made.** `client/src/look/Board.tsx` holds the pieces (head, stamp, steps, foot), `client/src/look/board.css` the styles; `App.tsx`, `InventoryPage.tsx`, `KanbanPage.tsx` and `GanttPage.tsx` use them only in the new look. Tests: `client/src/tests/look-board.test.tsx`.

**Checked on the finished build:** every page in Light and in Dark (of TimeCard's eight sections only one in Dark), and in Light at 1470, 1280, 820 and 390 px: no page scrolls sideways and no words are cut. Home is the same as before, pixel for pixel, in Light and Dark. With `?look=off` all 13 pages look the same as before. Filters, clearing, ticking, pressing a row, and the Gantt's four scales were used by hand on the finished build. **Not checked:** Safari, Firefox, a real phone, a screen reader.

## 13. Updates, where Bookmarks was

Asked for on 30 December 2026, with a picture of Recastable's Updates page: show recent updates "the same way for BuildFlow", make a system for them, and "remove 'Bookmarks' page and replace it with 'Updates'".

| Part of Recastable | In BuildFlow |
|---|---|
| The Updates page | The same page: its name, the gray card "What's new" with how many updates since when, then a post for each, newest first: a colored badge, the title, the day at the right, a sentence, the details, and a link that opens the page |
| New marks | What was added since your last visit says New while the page is open. Nothing is marked on a first visit |
| The megaphone in the bar | Updates stands where Bookmarks was, with a blue dot until the page has been opened. The megaphone moves under the mouse as Recastable's does. On a phone it is a row under More |
| The small card at the top left of Home | The newest three, one at a time, in the sky's empty corner: Back, Next, Got it, All updates, Esc and the arrow keys. It covers nothing. Closed once, it stays away until something is added. On a tablet or a phone it stands above the search bar |

**The list.** 41 updates at the start, since 15 July 2026, with the days taken from the history of the code. Nothing about the AI is in it, because the AI is out of the program.

**To add an update**, put one entry at the top of `UPDATES` in `client/src/updates/updates.ts`. The page, the dot and the card on Home follow by themselves, and `client/src/tests/updates-page.test.tsx` checks the entry.

**Chosen without asking**

- Starred pages are all kept. The Bookmarks button at the top left still opens them on every page, and pages are starred there or in the menus of the bar.
- What somebody has seen is kept per person, on their device.
- Somebody new who gets the tour doesn't get the card: everything is new to them.
- The window "What's new" that opened after signing in no longer does in the new look: the card replaces it. The front page's own list of releases and the "new version" notice stay as they were.
- With `?look=off` the Bookmarks page and that window are still there.

**How it is made.** `client/src/updates/`: `updates.ts` (the list), `seen.ts` (what was seen), `UpdatesPage.tsx`, `WhatsNew.tsx` (the card). `client/src/look/`: `updates.css`, `Megaphone.tsx`.

**Checked on the finished build:** the page and Home with the card, in Light and Dark, at 1470, 1147, 820, 390 and 320 px: nothing is cut or covered, no page scrolls sideways, every text has enough contrast. The card, the links, the dot and the New marks were used by hand. **Not checked:** Safari, Firefox, a real phone, a screen reader.

## 14. Pointing at a category

Asked for on 30 December 2026, with a picture of another program's bar: "When a user is hovering over the different categories make it so that it looks the same as the image reference."

- Pointing at an icon in the bar at the left puts a soft circle behind it and its name beside it, in a light pill: `#e6e6e6` with near-black words, 33 px high, corners of 12 px, 8 px from the circle. Measured in the reference. It grows in from the icon in 150 ms and is gone in 80. The same in Light and Dark, because the bar is black in both. Search, the small arrow and Settings do it too.
- **The menu of a category** (its pages with their counts, your saved views, the stars) used to open by pointing at the icon. It opens now by moving on to the name and resting there for 120 ms. A mouse that only passes over opens nothing. A press on the icon or on the name still opens the page.
- With the keyboard: Tab shows the name, the right arrow opens the menu, up and down walk it, Esc or the left arrow goes back.
- The names under the icons are as they were. With `?look=off` pointing opens the menu as before.

**How it is made.** `RailName` and `Sidebar` in `client/src/App.tsx`, `.rc-rail-name` in `client/src/look/frame.css`. Tests: `client/src/tests/look-frame.test.tsx`; tests open a menu with `openHubMenu()` from `client/src/test/appHarness.tsx`, in both looks.
