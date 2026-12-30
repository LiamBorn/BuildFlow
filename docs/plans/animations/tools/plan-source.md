# New animations for BuildFlow

Private page with the clips: https://claude.ai/artifact/KvVoYLoedUameNVzhFa9HJ

Status: a plan. Nothing in BuildFlow has changed. The user picks by looking at the clips; only then does anything get built.

The page with the clips is made from this folder (see the end). This file is made from `tools/moves.mjs` and `tools/plan-source.md` by `tools/page.mjs`: change those, not this file.

## In short

- 21 movements that BuildFlow doesn't have yet. ★ marks the ones I recommend: <!--STARS-->.
- The design stays exactly as it is: no new colors, sizes, texts or places. Only how things get from A to B changes.
- No new packages. The browser's own animation and what is already installed can do all of this.
- Ten references from Details were used for ideas and times. Their speeds are for websites (0.5 to 2 s). BuildFlow is a program you work in, so most of these take 0.2 to 0.6 s. Filling bars, charts and pictures take about a second; nobody waits for those.

## Rules for all of them

1. A movement goes from where something was to where it now is. It never starts from nowhere.
2. You never have to wait for it. You can keep clicking and typing. The one exception is number 15: the panel closes about 0.3 s later, so you can see the check.
3. Do something new in the middle of a movement, and it goes on from that point, without a jump.
4. If the Mac or phone asks for less motion, everything just jumps to its place, as it does now.
5. Only what is on the screen moves. Long lists don't get slower.
6. The times become names in `client/src/look/tokens.css`, next to the ones already there.
7. The look from before (`?look=off`) stays as it is.

<!--MOVES-->

## Already there, so not on the list

<!--THERE-->

## How it gets built

Each step is one commit, and each works by itself. Tests run in both looks after every step.

1. **The shared helper.** One small file, `client/src/look/moves.ts`: gliding to a new place, starting when something comes into view, and rolling a number. With its own tests, less motion included.
2. **Schedule:** 1, 2, 4, 5 and 6. First the Kanban landing and the Gantt row change, because those two cure a jump you see today.
3. **Lists:** 7, 10 and 11 (and 12, 13, 14 if picked).
4. **Reports:** 8 and 9, together, because they are in the same file.
5. **Buttons:** 15 (and 16, 17 if picked).
6. **Pictures:** 18 (and 19, 20, 21 if picked).
7. **Checking.** All tests in both looks; every movement in Light and Dark and on a phone; a Gantt with 200 jobs and a list with 200 rows. The longest gap between two frames has to stay under 34 ms while things move.

Number 3 is not in these steps. It needs a rule first: which jobs move along, what happens on a day off, and what if a crew is then booked twice.

## What could go wrong

- **Gantt with many jobs (1, 2).** The trial stretches the width of each bar, which costs more than moving it. When building, the bar is scaled instead, and only bars on the screen move.
- **Kanban (4, 6).** The trial shows a copy of the board until saving is done. In the program itself, the card should go to its new lane at once, and go back only if saving fails. That changes how saving works a little, so it gets its own tests.
- **Charts (8, 9).** The chart tool moves by itself today. That has to be switched off for these two, or both move at once.
- **Pictures (18).** They are now loaded as image files. To move their parts, they have to be put into the page as drawings.

## Where the times come from

Ten pages on Details were opened. The numbers there come from Details' own rebuilds of each website, not from the websites' code. Nothing from them was copied: no code, no pictures, no videos. There was no good example of a finished job, a shaking box, a ringing bell or a picture that comes to life, so those are my own proposals.

## How the clips were made

They show the real program in its present look, in a private copy with the demo company. The movements were added from outside while filming (`tools/trial.js`), so they show how it will look, but they are not the code that would be built. Time stands still while each frame is made, so the clips say nothing about speed.

```bash
node docs/plans/animations/tools/page.mjs
```

makes this file and the page. The clips come from the recorder of the redesign plan with this plan's own scenes. It needs a copy of BuildFlow running through `docs/plans/recastable-look/tools/serve.mjs`:

```bash
SCENES="$PWD/docs/plans/animations/tools/scenes.mjs" VIDEOS="$PWD/docs/plans/animations/videos" BASE=http://127.0.0.1:5210 node docs/plans/recastable-look/tools/record.mjs gantt
```
