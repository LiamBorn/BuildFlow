# Launch 4: safer sign-in

BuildFlow is a scheduling program for contractors (npm monorepo: `client` React 19 + Vite, `server` Express 5 + SQLite through sql.js with one file per workspace plus a main file with the logins, `shared`). It hasn't launched. The user owns it, looked at a launch plan (`docs/plans/launch/PLAN.md`, in your worktree) and asked for all of it to be built, in several chats, each in its own worktree. `docs/plans/launch/BUILD.md` holds the rules every chat follows, the ports and what "done" means; `docs/plans/launch/BRIEFS.md` says what was found out about each piece and where two pieces meet. You are the chat called `sign-in`. At the same time `honest-site` (public pages), `plans` (free days, limits, paying) and `history` (who changed what) are being built; the one that started you puts the branches together.

Until 2026-12-31 Settings showed a two-factor switch that stood on and did nothing; it has been taken out, and this piece builds the real thing. The user decides by looking and reads plain, short language. The Mac has about 20 GB of free disk but only 8 GB of memory, shared by four chats: keep to the rules about that in BUILD.md.

## The task

Build safer sign-in for BuildFlow: a second step with an app on the phone, changing one's password while signed in, and a list of signed-in devices. This is feature 7 of `docs/plans/launch/PLAN.md`. First check with `git rev-parse --show-toplevel` that you are in a worktree of your own under `.claude/worktrees/`; if you are in the main folder, stop and say so, and change nothing. Then read `docs/plans/launch/BUILD.md` (rules, ports, where new things go, when it is done), the parts `sign-in` and `history` of `docs/plans/launch/BRIEFS.md`, and feature 7 in `PLAN.md`; the clip the user saw is drawn in `tools/mock.mjs` and `tools/scenes.mjs` there.

Where it is: the login, session, password reset and Google or Microsoft sign-in code in `server/src/` (start at the `/api/auth` routes in `app.ts`), how calendar keys are kept encrypted (`BUILDFLOW_SECRET`), `client/src/onboarding/LoginPage.tsx`, and `client/src/settings/panes.tsx`. Logins live in the main database, not in a workspace's.

What to do:
1. The second step: turn it on by scanning a square code or typing a key into an authenticator app, and confirm with one code before it counts. Six digits by the public standard (RFC 6238), made with Node's own crypto and checked against the standard's published test values. The square code is drawn by code of your own: no package, no outside service, and a test that reads it back. The secret is kept encrypted the way calendar keys are; without `BUILDFLOW_SECRET` do what the calendar code does and say so on the page. A code works once.
2. Backup codes: shown once, kept only as hashes, each works once, new ones can be made.
3. Signing in asks for the second step after a password, after Google or Microsoft, and after a password reset. Nothing of the workspace is reachable between the first and the second step: test that against the routes, not only the page. Limits on tries as for signing in, counted per account as well.
4. Turning it off, making new backup codes and changing the password ask for the password again (or for a code, for somebody who signs in with Google or Microsoft and has no password). Changing the password signs the other devices out and sends a mail about it.
5. The devices: browser, system and last use in plain words, this one marked, one button to sign one out and one to sign the others out; it works at once. The Macs under "Devices" in Settings are something else: link to them.
6. Somebody without phone and without codes: decide how they get back in without opening a door for others, say it plainly on the page, and explain your choice in the note.
7. The shared demo login can't be changed by anybody, on the server too. A settings page `security` called "Security" under Account; the login page keeps its design.
8. Report every such event (signed in, second step on or off, password changed, device signed out) through one function of your own, so it can be joined to `history` later. Never write a code, a secret or a password into it or into a log.

When all of it works, read your own server code once more as somebody who wants to get in without the second step, and write down what you tried.

Done when: BUILD.md's "Done means" list is met; every way in was tried by hand in your private copy with test accounts made there; people who are signed in today stay signed in after the change; and `docs/plans/launch/notes/sign-in.md` says what was built, what you chose, and what isn't checked (a real phone app, if you had none). Commit on your own branch only and give the commit in your last message.
