# New animations for BuildFlow

Private page with the clips: https://claude.ai/artifact/KvVoYLoedUameNVzhFa9HJ

Status: all 21 are built, on 2026-12-30. First the 12 recommended ones (★), after the user said "Build the 12 recommended animations and then add it to the program", then the rest, after "Build the other nine animations too". Every clip shows the program itself.

The page with the clips is made from this folder (see the end). This file is made from `tools/moves.mjs` and `tools/plan-source.md` by `tools/page.mjs`: change those, not this file.

## In short

- 21 movements. All of them are built. ★ marks the ones I recommended first: 1, 2, 4, 5, 6, 7, 8, 9, 10, 11, 15, 18.
- The design stays exactly as it is: no new colors, sizes, texts or places. Only how things get from A to B changes.
- No new packages. The browser's own animation and what is already installed can do all of this.
- Ten references from Details were used for ideas and times. Their speeds are for websites (0.5 to 2 s). BuildFlow is a program you work in, so most of these take 0.2 to 0.6 s. Filling bars, charts and pictures take about a second; nobody waits for those.

## Rules for all of them

1. A movement goes from where something was to where it now is. It never starts from nowhere.
2. You never have to wait for it. You can keep clicking and typing. The one exception is number 15: the panel closes about 0.3 s later, so you can see the check.
3. Do something new in the middle of a movement, and it goes on from that point, without a jump.
4. If the Mac or phone asks for less motion, everything just jumps to its place, as it does now.
5. Only what is on the screen moves. Long lists don't get slower.
6. The times have names: `MS` in `client/src/look/moves.ts` for what a script moves, `client/src/look/tokens.css` for the ring and the check.
7. The look from before (`?look=off`) stays as it is.

## Schedule

Jobs really move here, so this is where it helps most.

### 1. The Gantt stretches when you zoom ★ (built)

- **Where:** Gantt Chart
- **What it does:** Going from Month to Day or Week, every bar grows out of its old size to its new dates. Then the arrows draw themselves from job to job. When the page opens, the bars come in by date.
- **Before:** On opening, the bars grow in all at once and the arrows fade in. On zooming, everything jumps.
- **Numbers:** Bars 520 ms. Arrows 260 ms each, 45 ms apart. On opening, 60 ms between bars.
- **Details:** [Eleken](https://www.details.so/inspo/eleken-8d5f82) (close: schedule bars that become solid one after the other); [Obys](https://www.details.so/inspo/obys-88dchv) (partly: lines that draw themselves)
- **Size and place in the code:** Medium. look/gantt.tsx, components/ui/gantt.tsx, schedule/GanttDependencyLinks.tsx
- **Clip:** `videos/gantt.mp4`

### 2. A moved bar settles in ★ (built)

- **Where:** Gantt Chart
- **What it does:** Let go of a bar and it slides into its row. The rows that change places glide past each other, the arrows bend along, and the Undo line opens softly.
- **Before:** The bar disappears and grows again, the rows swap in one jump, and the Undo line pushes the whole board down.
- **Numbers:** Rows and bar 360 ms with a small spring. Undo line 260 ms.
- **Details:** [Aave](https://www.details.so/inspo/aave-ed28b5) (partly: neighbors that make room with a spring)
- **Size and place in the code:** Medium. look/gantt.tsx, components/ui/gantt.tsx, schedule/GanttDependencyLinks.tsx
- **Clip:** `videos/settle.mp4`

### 3. Linked jobs move along (built)

- **Where:** Gantt Chart
- **What it does:** Move one job and the jobs that wait for it move along, one after the other. Each shows how many days it moved, and a dashed outline shows where it was. One Undo puts everything back.
- **Before:** Only the job you dragged moved. The jobs behind it stayed where they were.
- **Numbers:** 420 ms per job, 90 ms between jobs, 130 ms between one link and the next. The last one starts within 0.9 s, however many there are. The tags leave after 1.1 s.
- **Details:** [Eleken](https://www.details.so/inspo/eleken-8d5f82) (the idea only: one bar lands, then the next)
- **Size and place in the code:** Large. schedule/ripple.ts (which jobs move), schedule/hooks.tsx, schedule/pages/GanttPage.tsx, look/gantt.tsx
- **Note:** This one really changes dates. A waiting job moves only later, and only as far as its link needs. Finished jobs and jobs pinned to a date stay. Crew bookings go with their job, and if a crew would be booked twice, you are asked first. It works when you drag on the Gantt.
- **Clip:** `videos/ripple.mp4`

### 4. Cards make room, and yours lands ★ (built)

- **Where:** Kanban
- **What it does:** The other cards slide apart to open a gap. Your card lands exactly where you let go, the cards beside it give a little, and the counts above the lanes roll.
- **Before:** The card flies back to its old lane first, then pops up in the new one after saving. The Undo line pushes the board down.
- **Numbers:** Making room 300 ms, landing 420 ms with a small spring, counts 260 ms.
- **Details:** [Aave](https://www.details.so/inspo/aave-ed28b5) (partly: cards that make room, under the mouse, not while dragging)
- **Size and place in the code:** Medium. look/moves.ts, look/landing.ts, schedule/parts/kanban.tsx, schedule/parts/carry.tsx
- **Clip:** `videos/kanban.mp4`

### 5. Months slide the way you go ★ (built)

- **Where:** Month, and the week on the Gantt
- **What it does:** The next month comes in from the right, the one before from the left. The date at the top moves along.
- **Before:** The days fade in, the same in both directions.
- **Numbers:** 420 ms for the calendar, 300 ms for the date.
- **Details:** [Effortel](https://www.details.so/inspo/effortel-davxry) (partly: stepping through years by direction, there up and down)
- **Size and place in the code:** Small. look/slide.tsx, look/gantt.tsx, schedule/parts/month.tsx
- **Note:** The clip shows Month. The week arrows on the Gantt do the same.
- **Clip:** `videos/month.mp4`

### 6. A finished job gets its moment ★ (built)

- **Where:** Kanban
- **What it does:** Drop a job in Complete and a check draws itself on the card, with one small burst of color. Just once, and it doesn't stop you from working on.
- **Before:** Nothing special. It lands like any other card.
- **Numbers:** Check 380 ms, burst 820 ms, gone after 1 s.
- **Details:** No good example found. My own proposal.
- **Size and place in the code:** Small. look/landing.ts, schedule/parts/kanban.tsx
- **Clip:** `videos/finish.mp4`

## Numbers and charts

Bars and lines that show how much, by getting there.

### 7. Progress bars fill up ★ (built)

- **Where:** Projects, Crews, Field Updates
- **What it does:** Each bar fills to its number when it comes into view, and the number counts along. Row by row.
- **Before:** In these lists the bars stand still. On Home and TimeCard they already grow.
- **Numbers:** 760 ms per bar, 55 ms between rows.
- **Details:** [Dgrees](https://www.details.so/inspo/dgrees-ad72jo) (partly: one bar that fills in 2 s)
- **Size and place in the code:** Small. look/lists.tsx, look/charts.ts, App.tsx (the lists' progress cell)
- **Clip:** `videos/fill.mp4`

### 8. Charts draw when you get there ★ (built)

- **Where:** Reports
- **What it does:** The columns grow from the ground, month by month. The line draws from left to right, and the crews' bars fill.
- **Before:** Columns and line already draw, but as the page opens, while they are still below the edge of the screen. By the time you scroll there, it's over.
- **Numbers:** Columns 560 ms, 70 ms apart. Line 900 ms. Crew bars 760 ms.
- **Details:** [Obys](https://www.details.so/inspo/obys-88dchv) (close: lines and figures that start when you reach them)
- **Size and place in the code:** Small. look/charts.ts, charts/AppCharts.tsx, App.tsx (Crew Efficiency)
- **Clip:** `videos/charts.mp4`

### 9. Every month keeps its own column ★ (built)

- **Where:** Reports
- **What it does:** Choose another period and October's column slides to its new place. Months that come in grow from the ground, and the line bends into its new shape.
- **Before:** July's column turns into October's, because the chart only counts first, second, third. The line needs 1.5 s.
- **Numbers:** 460 ms for columns and line.
- **Details:** [Synthesis](https://www.details.so/inspo/synthesis-df8d30) (the idea only: dots that regroup and stay the same dots)
- **Size and place in the code:** Medium. look/charts.ts, charts/AppCharts.tsx
- **Note:** The chart's past and coming months are made up for the clips, so there is something to see.
- **Clip:** `videos/morph.mp4`

## Lists

Rows you can follow with your eyes when the order changes.

### 10. Rows glide when you sort or filter ★ (built)

- **Where:** All lists
- **What it does:** Sort by progress and every row glides to its new place. Filter, and the rows that stay close up.
- **Before:** Nothing moves. The list is suddenly in another order.
- **Numbers:** 380 ms, 14 ms between rows.
- **Details:** [Synthesis](https://www.details.so/inspo/synthesis-df8d30) (the idea only: things that glide into a new group)
- **Size and place in the code:** Medium. look/lists.tsx, App.tsx and inventory/InventoryPage.tsx (the lists' rows)
- **Note:** Only for rows you can see. A long list doesn't get slower.
- **Clip:** `videos/rows.mp4`

### 11. The name flies into its panel ★ (built)

- **Where:** Projects, Crews, Inventory
- **What it does:** Click a project and its name flies from the row into the panel at the right. You see which row you opened.
- **Before:** The panel slides in from the right. The name is just there.
- **Numbers:** 440 ms, in a small arc.
- **Details:** [Clou](https://www.details.so/inspo/clou-yb3ytu) (the idea only: a row that opens its own panel)
- **Size and place in the code:** Medium. look/lists.tsx, App.tsx (rows and side panel)
- **Clip:** `videos/fly.mp4`

### 12. A new row opens its place (built)

- **Where:** All lists
- **What it does:** Save a new project and the rows move apart. The new one drops in and glows once.
- **Before:** The panel closed and the row was there, marked light blue.
- **Numbers:** Making room 380 ms, glow 1.7 s.
- **Details:** [Clou](https://www.details.so/inspo/clou-yb3ytu) (partly: a row that opens under another); [Obys](https://www.details.so/inspo/obys-88dchv) (partly: extra rows that arrive one by one)
- **Size and place in the code:** Small. look/lists.tsx
- **Clip:** `videos/added.mp4`

### 13. A deleted row closes (built)

- **Where:** All lists
- **What it does:** The row slides away to the left and the rows below move up.
- **Before:** The row was suddenly gone.
- **Numbers:** Out 220 ms, closing up 420 ms.
- **Details:** [Clou](https://www.details.so/inspo/clou-yb3ytu) (partly: a row that closes again in 500 ms)
- **Size and place in the code:** Small. look/lists.tsx
- **Clip:** `videos/gone.mp4`

### 14. One highlight glides along (built)

- **Where:** All lists
- **What it does:** The gray behind the row under your mouse glides from row to row.
- **Before:** Each row turned gray by itself, in 100 ms.
- **Numbers:** 180 ms.
- **Details:** [Offforum](https://www.details.so/inspo/offforum-c7bb71) (partly: schedule rows that light up under the mouse)
- **Size and place in the code:** Small. look/lists.tsx, look/parts.css
- **Note:** Only for a mouse. On a phone nothing changes.
- **Clip:** `videos/highlight.mp4`

## Buttons and answers

The program shows that it heard you.

### 15. Save turns into a check ★ (built)

- **Where:** All forms
- **What it does:** The button shows a turning ring while it saves, and then a check. Only then does the panel close.
- **Before:** The button says Saving Changes, and then the panel closes. You don't see that it worked.
- **Numbers:** Ring 760 ms a turn, check 240 ms. The panel closes about 0.3 s later than today.
- **Details:** [Madar](https://www.details.so/inspo/madarplatform-yikdig) (partly: a button that changes shape, without a check)
- **Size and place in the code:** Small. look/save.ts, look/parts.css, and every form's button
- **Note:** In the clip, saving is slowed down so you can see the ring.
- **Clip:** `videos/save.mp4`

### 16. The wrong box shakes its head (built)

- **Where:** All forms, shown on TimeCard
- **What it does:** Fill in something that can't be right, and exactly those boxes shake once, with a red edge.
- **Before:** A red line of text appeared below. The boxes themselves showed nothing.
- **Numbers:** 380 ms, 7 px at most. Red edge 1.5 s.
- **Details:** No good example found. My own proposal.
- **Size and place in the code:** Medium. look/wrong.ts, and the forms say which box is wrong
- **Note:** Also for empty boxes that have to be filled in, everywhere.
- **Clip:** `videos/shake.mp4`

### 17. The bell rings by itself (built)

- **Where:** Top right, every page
- **What it does:** When something new comes in, the bell swings and the red number pops up.
- **Before:** The bell only swung when your mouse was on it. The number already popped.
- **Numbers:** 900 ms, once, however much comes in together.
- **Details:** No good example found. My own proposal.
- **Size and place in the code:** Small. look/bell.ts, App.tsx (the bell)
- **Note:** In the clip, the two messages are made up.
- **Clip:** `videos/bell.mp4`

## Whole pages

Atmosphere. Nice to have, never in the way.

### 18. The picture comes to life once ★ (built)

- **Where:** The top of every page
- **What it does:** As a page opens, its picture does one small thing. The clock's hands turn, the calendar gets its check, the cards fan out, the crane swings its load, the vest sways.
- **Before:** The picture arrives and floats gently.
- **Numbers:** 0.7 to 1.8 s, once, while the page is already usable.
- **Details:** No good example found. My own proposal.
- **Size and place in the code:** Medium. look/pictures.ts, look/Sky.tsx
- **Note:** All 13 pictures have their own gesture. The clip shows five of them.
- **Clip:** `videos/pictures.mp4`

### 19. Cards come up as you scroll (built)

- **Where:** Home, Reports
- **What it does:** Blocks further down fade in and rise when you reach them.
- **Before:** Everything rose once, as the page opened.
- **Numbers:** 420 ms, 34 px, 45 ms apart.
- **Details:** [Obys](https://www.details.so/inspo/obys-88dchv) (close: rows that rise when you reach them)
- **Size and place in the code:** Small. look/rises.ts
- **Note:** Only for blocks you scroll to. Jump past them and they are simply there.
- **Clip:** `videos/rise.mp4`

### 20. The sky gets depth (built)

- **Where:** The top of every page
- **What it does:** Move your mouse and the near stars move more than the far ones. The picture leans the other way.
- **Before:** The stars twinkled in place.
- **Numbers:** Follows the mouse. Near stars up to 30 px, far ones hardly at all.
- **Details:** [Synthesis](https://www.details.so/inspo/synthesis-df8d30) (the idea only: dots that move away from the mouse)
- **Size and place in the code:** Small. look/Sky.tsx
- **Clip:** `videos/sky.mp4`

### 21. Dark opens as a circle (built)

- **Where:** Settings, Preferences
- **What it does:** Choose Dark and it spreads over the screen from the button, like a drop of ink. Light does the same.
- **Before:** The colors changed at once.
- **Numbers:** 620 ms.
- **Details:** [Latente](https://www.details.so/inspo/latentelight-fdbca3) (partly: a scene that goes from evening to day)
- **Size and place in the code:** Small. look/spread.ts, PreferencesMenu.tsx
- **Clip:** `videos/circle.mp4`

## Already there, so not on the list

- Pages fade over, titles come in word by word, and the sky changes color
- The black pill turns with your wheel, and both bars pop in and out
- Panels, drawer, search window, dialogs, menus and tips
- Numbers roll, and the switch and tabs slide
- Gantt bars grow when the page opens, and dates show while you drag
- A carried card tilts, and the lanes show where it would go
- Bars grow on Home and TimeCard
- Notifications come in one after the other, and the count pops
- A row you jump to glows, and changes by others flash

## How it was built

The picked ones, in this order. Tests ran in both looks. The movements have their own tests in `client/src/tests/look-moves.test.tsx`, less motion and the look before included.

1. **The shared helper.** One small file, `client/src/look/moves.ts`: gliding to a new place, starting when something comes into view, and counting a number up.
2. **Schedule:** 1, 2, 4, 5 and 6. First the Kanban landing and the Gantt row change, because those two cure a jump you see today.
3. **Lists:** 7, 10 and 11.
4. **Reports:** 8 and 9, together, because they are in the same file.
5. **Buttons:** 15.
6. **Pictures:** 18.
7. **Checking.** All tests in both looks; all 21 in Light and Dark, nine of them (1, 5, 8, 10, 13, 15, 16, 19, 20) at phone size too; a Gantt with 200 jobs and a list with 200 rows. The longest gap between two frames has to stay under 34 ms while things move.

Measured on the built program in Chrome, on this Mac, with the demo company: the longest gap is 35 ms, with one exception, a new row's first picture (54 ms). With 200 jobs or projects the first twelve stay at 21 ms. Two exceptions there: a Gantt with 200 jobs has a gap of 0.08 s as it opens, just before its bars come in, and one of 0.07 s when linked jobs move along, as the saved plan is drawn. Opening the week from the months on the Gantt takes about 0.3 s before the first picture, because the chart itself is drawn anew.

One thing outside the list had to change for that. About 300 rules in the older style files began with `body:has(.app-shell…)`, and with those the browser went through the style of every element whenever anything was added to the page: 130 ms on the Gantt, in the middle of a movement. `client/look-layers.ts` now turns them into marks on the body (`client/src/look/BodyMarks.tsx`). They reach the same elements as before, in both looks.

### The other nine

1. **Lists:** 12, 13 and 14, in the same file as 7, 10 and 11.
2. **Answers:** 16 and 17. For 16 each form had to say which of its boxes is wrong, so a screen reader hears it now too.
3. **Pages:** 19, 20 and 21.
4. **Number 3,** the only one that changes what the program does. Its rule is in `client/src/schedule/ripple.ts` with its own tests in `ripple.test.ts`.

### The rule of number 3

It is the rule BuildFlow already had for a job that finishes late (`server/src/variance.ts`), now also for a bar you drag on the Gantt:

- A job moves along if a link says it waits for the moved one, or for another job that moves along.
- It moves only as far as its link needs. A job with room to spare takes up the delay and stays put.
- It never moves earlier.
- Finished jobs stay, and so do jobs that must start on their own day.
- Days off count as days off, as everywhere in the schedule.
- Crew bookings go with their job. If a crew would be booked twice, the one question that was always there comes first, for all of it together.
- It is one save and one Undo.
- The server takes at most 200 changes at once. If there would be more, only the dragged job moves, and the line above the chart says so.
- It is for dragging on the Gantt. Changing dates in a job's panel, on Month or in the look before moves that one job, as it always did.

## Good to know

- **Kanban (4, 6).** A dropped card goes to its new lane at once and goes back only if saving fails. Before, it went home first and turned up in the new lane after saving. The look before still does that.
- **Charts (8, 9).** The chart tool's own movement is off in the new look, or both would move at once.
- **Pictures (18).** A picture is put into the page as a drawing while it plays its gesture, and ends exactly as the image it stands for.
- **A new or deleted row (12, 13).** Up to six at once. A bigger change, such as an import, is simply there.
- **Dark as a circle (21).** The browser draws it from a picture of the page before. Where a browser can't do that, the colors change at once, as they did.
- **Waiting for you (7, 8, 19).** What is still below the edge of the screen stands there finished until its edge comes in, so a print, a search or a screen reader never meets an empty chart.

## Where the times come from

Ten pages on Details were opened. The numbers there come from Details' own rebuilds of each website, not from the websites' code. Nothing from them was copied: no code, no pictures, no videos. There was no good example of a finished job, a shaking box, a ringing bell or a picture that comes to life, so those are my own proposals.

## How the clips were made

They show the real program in its present look, in a private copy with the demo company. Everything that moves is the program's own. Time stands still while each frame is made, so the clips say nothing about speed.

```bash
node docs/plans/animations/tools/page.mjs
```

makes this file and the page. The clips come from the recorder of the redesign plan with this plan's own scenes. It needs a copy of BuildFlow running through `docs/plans/recastable-look/tools/serve.mjs`:

```bash
SCENES="$PWD/docs/plans/animations/tools/scenes.mjs" VIDEOS="$PWD/docs/plans/animations/videos" BASE=http://127.0.0.1:5210 node docs/plans/recastable-look/tools/record.mjs gantt
```
