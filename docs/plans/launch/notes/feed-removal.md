# Taken off the team: the open Schedule stops at once

Built on 31 December 2026, on top of the work of the chat `sign-in`. It closes one point of that chat's list "Found on the way, not changed".

## What was wrong

When an Owner or Admin removed somebody, that person's login went, but a Schedule they had open kept getting live changes (who changed which booking) until the page was loaded again. A test showed it before anything was changed.

## What happens now

- **On the server:** a live feed knows whose it is, and removing somebody ends all of that person's feeds in that workspace, on every device. The feeds of the others go on, and so does the person's feed of another workspace, also in the same browser.
- **On the page:** it stops listening for good and goes to the sign-in page. In a real Chrome that took 0.2 seconds, and the page did not ask for the feed again.
- **A removal that is refused** ends nothing.

## A lower permission level

The feed stays open, and that is right: Owner, Admin and Member may all read the schedule, and a feed says the same to each of them. The server refuses changes from the first moment. The page itself learns the new level when it next loads the workspace, which the next change by somebody else also makes it do.

## Tests

`server/test/live-removal.test.ts` is new, and `client/src/schedule/live.test.ts` has two more.

The whole suite ran once at the end, and `check.sh` passes.

- **Page:** 1,339 passed. **Shared:** 166 passed.
- **Server:** 717 passed and 5 failed. Four are the weather tests that BUILD.md names. The fifth, in `sign-in.test.ts`, got a "not found" for a page that exists, which BUILD.md describes as two test runs meeting on one port. Alone it passed three times out of three.

## Not checked

The browser check was at 1440 px, in the light look, on Month. The other Schedule pages use the same code. Nothing new is drawn on any page.

## Found on the way, not changed

The first three were tried in a test that isn't kept.

- **Somebody who leaves by themselves** (`POST /api/org/leave`) still gets live changes on their other devices. It is the same gap, and one more call of `live.remove` closes it.
- **Removing somebody deletes their whole login.** If they had made a workspace of their own, they can't sign in to it any more, and nobody else can open it either. Its data stays on the server.
- **A former owner can't always be removed.** If the workspace was their second one and they handed it over, the new owner gets "That person is not in this workspace." Handing it over also makes them an Admin in their own first workspace, because the server keeps one level per login (`accounts.role`).
- **The sign-in page tells a removed person** "You were signed out: from another device, by a new password, or after a long time. Sign in again." None of that is so, and signing in won't work.
- **A Member still sees "New job"** on Month. The server refuses the job.

## For the Updates page

Nothing: this is a correction nobody has to learn.
