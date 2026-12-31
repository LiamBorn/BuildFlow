# New animations for BuildFlow

Private page with the clips: https://claude.ai/artifact/KvVoYLoedUameNVzhFa9HJ

Status: all 21 are built, on 2026-12-30. First the 12 recommended ones (★), after the user said "Build the 12 recommended animations and then add it to the program", then the rest, after "Build the other nine animations too". Every clip shows the program itself.

The page with the clips is made from this folder (see the end). This file is made from `tools/moves.mjs` and `tools/plan-source.md` by `tools/page.mjs`: change those, not this file.

## In short

- 21 movements. All of them are built. ★ marks the ones I recommended first: <!--STARS-->.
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

<!--MOVES-->

## Already there, so not on the list

<!--THERE-->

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
