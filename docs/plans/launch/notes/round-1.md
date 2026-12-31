# Round 1, put together (31 December 2026)

The four branches of round 1 (`honest-site`, `history`, `sign-in`, `plans`) are joined on `claude/recastable-redesign-fca6ef`. What each one built is in its own note beside this one. This is what was added so that they work as one program.

## What was connected

- **Sign-ins are in the history.** `server/src/features/sign-in/history.ts` writes a line for signing in and out, two-step sign-in on or off, a spare code used, a password changed, a lost phone. The history hides nothing else about them. Signing up and joining with an invite had their own lines already.
- **A new person is named from the first line.** Every visitor of the public pages is in the shared demo, so the history said that "Demo User" had made a new customer's workspace. `newPerson` in `app.ts` says who it is before anything is saved, in all three ways in (signing up, Google or Microsoft, an invite).
- **The history can be read without a plan**, like everything else that is only reading. So can everything about signing in.
- **One place for the prices.** The public pages take prices, the number of free days and the free plan's five people from `shared/src/plans.ts`.
- **Security, Privacy and Terms** say what is there now: two-step sign-in, the list of devices, the history. The help center has answers for the new things, and the Updates page has four entries.

- **Business is $25** a person a month, $20 by the year (the user, 31 December 2026). `shared/src/plans.ts` is the only place it is written.
- **Server tests no longer fail now and then.** They could be given a port another program on this Mac held, and that program answered. `server/test/support/ownPort.ts` says how.

## How it was tested

- **Page:** the new look, 1,448 passed and 8 skipped, before the new price; the 11 files the price and the public pages touch again after it. The look before, 1,448 passed and 5 failed: the plan tests didn't close the "What's new" window that greets a login there. They do now, and pass in both looks.
- **Server:** 833 passed, 2 skipped, 4 failed: the four of `weather-conflicts.test.ts` that count on the next workday, New Year's Day.
- **Shared:** 170 passed. Types, lint, styles and formatting pass.
- **Data of the version before**, opened with this one: nothing lost, eight new tables, old passwords and sessions still work.
- By hand, with test accounts: two-step sign-in, the history as Owner and as Member, Billing, sign-up, the public pages, Updates; 1440, 768 and 390 px, light and dark, and the look before.

## Small fixes after round 1

Joined on 31 December 2026, on the user's yes to each:

- The keys of connected calendars are encrypted (`calendar-keys.md`), and a calendar stays connected when Google or Microsoft is down (`calendar-outage.md`).
- Somebody who is removed gets no more live changes in a Schedule that is still open (`feed-removal.md`).
- The menu of Settings isn't cut off at tablet width, and the window's corners are clean.
- Billing says "the Owner" once where a workspace has none, as in the demo.
- Settings shows History in the demo. Its person in the team has no login, so `activeUser.permission` is null there. The page is told the login's own level as `account.level`, and only History goes by it: with that level everywhere, the demo would show the Owner's buttons too.

**Tested together:** the page in the new look 1,459 passed and in the look before 1,463; the server 854 passed and 4 failed, the ones that count on New Year's Day; shared 170. In the browser as the demo, as Owner and as Member, at 1117, 800 and 390 px. **Not checked:** a real Google or Outlook calendar.

## Round 2 must know

- A table, column or setting that is new needs a decision in `features/history/decided.ts`; a route or right that is new needs one in `features/plans/lock.ts`. The tests say so when it is missing.
- A route that makes a login says who it is first (`thisIs` in `features/history/who.ts`).
- `turn.mjs` is first come, first served now, and `--who` lists who is waiting. Chats that started waiting with the older one may still go first.
