# Building the launch plan: rules for every chat

On 2026-12-31 the user looked at the plan and said: "Look through the plan that you just created 'Launch Plan' and then open up multiple worktrees and build it within the program. Make sure to look at all the steps and open chats/worktrees to build it." This file is what all of those chats share. The plan itself is `PLAN.md` beside this file; the clips of each feature were drawn by `tools/mock.mjs` and `tools/scenes.mjs`, so those two files show how the user has seen it and said yes to it. `BRIEFS.md` has what each piece needs to know and where two of them meet; `chats/<chat>.md` is a chat's full task.

## The pieces

| Round | Chat | What | Page port | API port |
|---|---|---|---|---|
| 0 | room | Settings that do nothing go; one place each for new settings pages, routes and tables | 5220 | 4340 |
| 1 | honest-site | Step 1 for the public pages, the front page, the help and the topics | 5221 | 4341 |
| 1 | plans | Feature 8 and everything under "Money" | 5222 | 4342 |
| 1 | history | Feature 6 | 5223 | 4343 |
| 1 | sign-in | Feature 7 | 5224 | 4344 |
| 2 | your-data | Download and delete, a place for files, backups that were tried, a note when something breaks | 5225 | 4345 |
| 2 | lists | Feature 3 | 5226 | 4346 |
| 2 | week | Feature 4, the time zone of "today", and "Small things" | 5227 | 4347 |
| 2 | share | Feature 2 | 5228 | 4348 |
| 3 | send | Feature 1 | 5229 | 4349 |
| 3 | notify | Feature 5 | 5230 | 4350 |
| after launch | daily-log | Feature 9 | 5231 | 4351 |
| after launch | files | Feature 10 | 5232 | 4352 |

A round starts when the one before it is put together. Only the chat that wrote this file puts branches together. Round 0 is done (`41b3f72`), and so is round 1 (`notes/round-1.md`). The app makes no new worktree with less than 5.4 GB free on the disk, and says nothing when it refuses: look whether the worktree is there after starting a chat. A chat started from a card gets a worktree cut from an older branch, so its first step is `git merge --ff-only claude/recastable-redesign-fca6ef`.

## Picks (the ones with a star in the plan)

- The 8 features with a star first, then Daily log and Files.
- 14 days of everything, then Free for up to 5 people.
- It stays on the server it is on. Nothing may depend on the address buildflow.com: read the address from the setting that is there (`BUILDFLOW_PUBLIC_URL`, `appOriginFor`), because it isn't known yet whether the user owns it.
- Whatever needs an outside account (email, texts, payments) is built to its end and works without the account: texts and mails are written to the log, and the page says in plain words what isn't set up yet. The user makes the accounts and types in the keys. Never ask for a key, never read or print one.

## Rules

1. **Leave alone:** ports 5173 and 4300 (the user's copy, open in their browser), 5190, 5191 and 4310, 3000; the main folder; every other worktree. Never copy `server/.env`: it sends mail to an outside inbox. Never open the user's data in `server/data` of the main folder.
2. **Commit on your own branch only.** No push, no merge, no pull request, no deploy. End commit messages with the attribution line your own instructions give.
3. **No new packages and no downloads.** Everything here can be done with what is installed. If you think not, stop and ask, naming the package, where it comes from and its size.
4. **One heavy thing at a time on this Mac** (8 GB of memory, about 3 GB of free disk, several chats). Run tests, type checks, builds and anything with a browser through `node docs/plans/launch/tools/turn.mjs <chat> -- <command>`, in the background when it may have to wait. While you work, run only the test files that belong to what you changed. The whole suite once, at the end: page (`client`, `--maxWorkers=3`), server and shared (one worker each) side by side in one turn. Types, lint, styles and formatting together: `turn.mjs <chat> -- zsh docs/plans/launch/tools/check.sh`, about a minute. A server test that fails now and then with an answer that can't come from its own server (a 404 "Not Found" on a route that exists, a 401 for a login that is fine, a connection that times out) was given a port another program on this Mac already had. That was found on 2026-12-31, and `server/test/support/ownPort.ts` ends it; a branch without that file still has it. An earlier version of this rule blamed two test runs meeting on one port. Still only one server test run at a time, for the memory. Never keep a browser open between checks.
   Known on 2026-12-31, the same without any change of yours: four tests in `server/test/weather-conflicts.test.ts` fail, because the next weekday is New Year's Day, a day off. The chat `week` corrects them.
5. **Private copy.** `zsh docs/plans/launch/tools/setup.sh` makes the worktree ready. Start your own API with its own data (`BUILDFLOW_DATA_FILE=<your scratch folder>/data/buildflow.sqlite PORT=<your API port> npx tsx src/index.ts` in `server/`, not `tsx watch`) and your own page (`node docs/plans/recastable-look/tools/serve.mjs --port <your page port> --api <your API port>`). Use the demo workspace or test accounts you make there. Stop both by their process id when you are done.
6. **Deleting.** Only what you made yourself in this worktree or your scratch folder. If a safety check refuses something, don't work around it.
7. **Private.** The user's name, email and the program's name go into nothing that is sent outside, web searches included. No "Liam" in code or sample data.
8. **Keep what is there.** BuildFlow's name, logo and words, every page and all information that is true. No AI feature. `?look=off` (the look before) must keep working, but new things only have to look finished in the new look.

## Where new things go

So that several branches can be put together without a fight, write new code in files of your own and touch the shared big files (`client/src/App.tsx`, `server/src/app.ts`, `server/src/database.ts`, `shared/src/index.ts`) only with the few lines that call it. Don't reformat or tidy lines you don't need.

- **A settings page:** one entry in `client/src/settings/panes.tsx`, the page itself in a file beside it.
- **Routes:** `server/src/features/<chat>/routes.ts`, called from `server/src/features/index.ts`. Every route needs a line in `ROUTE_POLICY` (`server/src/permissions.ts`); a route that needs the workspace must sit under a prefix in `OPS_PREFIXES` (`app.ts`), or it silently reads the wrong database. `server/src/features/index.ts` explains both.
- **Tables and columns:** `server/src/features/<chat>/tables.ts`, listed in `server/src/features/tables.ts` by NAME. Never add a number to `SCHEMA_MIGRATIONS`: two branches with the same number would silently skip one of them for good.
- **What client and server share:** a file of its own in `shared/src/`, with one `export` line in `index.ts`.
- **Styles:** a file of your own under `client/src/look/` or next to your component, built from the tokens in `look/tokens.css` and the parts in `look/` (`parts.css`, `Board.tsx`, `lists.tsx`, `windows.css`). Read `docs/plans/recastable-look/PLAN.md`, sections 11 to 14, first: every page but Home follows Month's design. Look at how the page beside yours does it and do the same.
- **The Updates page:** don't edit `client/src/updates/updates.ts` (every branch would touch the same line). Write your entry, ready to paste, in your note.

## Words

The user and their customers are not programmers. Plain, short, friendly. Say what happens, not how. No promise that isn't kept by the program.

## Done means

- It works in your private copy, tried by hand in a browser: light and dark, 1440, 768 and 390 px wide, with the keyboard, with an empty workspace, and as a Member as well as an Owner. No script errors, nothing cut off, no sideways scroll.
- Tests of its own on the server and the page. The whole suite passes in the new look, and so does `check.sh` (types, lint, styles, formatting). A test that failed before you came is named, not hidden.
- `docs/plans/launch/notes/<chat>.md`: what was built, what you chose without asking, what isn't done or not checked, what the user must set up, and the entry for the Updates page.
- Committed, with a clean `git status`. Your last message says in plain words what was built, what to look at, and what is open.
