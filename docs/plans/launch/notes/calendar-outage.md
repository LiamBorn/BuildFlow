# A calendar survives an outage

Built on 31 December 2026 by the chat `calendar-outage`, on top of `calendar-keys`.

## What was wrong

A calendar's access key runs out every hour, and the next read asks Google or Microsoft for a new one. When that failed, for whatever reason, the person's connection was deleted. So a short outage at Google disconnected everybody whose key ran out in that moment, without a word, and they had to connect again.

## What was built

- **Only a refused key ends a connection.** That is the answer `invalid_grant`: the person took BuildFlow's access away, or the key is too old. The panel then offers Connect, as before.
- **After every other error the calendar stays connected.** That is when the provider can't be reached, answers too late, answers with an error like 500 or 429, or sends no key. The Meetings panel says "Google Calendar could not be reached just now, so its meetings are missing. Sync to try again." The next read tries again by itself.
- **A wrong or missing client id or secret** keeps the connection too. It is the server's setup, and once that is right the calendars work again without anybody connecting anew.

The change is in `calendarAccessToken` and `postToken` in `server/src/calendar.ts`. The page needed none: it had that message already.

## Good to know

- **A wrong client secret looks like an outage.** The panel says "could not be reached", and the server's log says nothing. Microsoft's client secrets run out after a while, so this can happen some time after launch. A line in the log would help; that isn't built.
- **Microsoft can also ask for the person to sign in again** with another word than `invalid_grant` (`interaction_required`). Then the calendar stays connected and can't be read until the person disconnects it and connects it again.

## Checked

New tests: `server/test/calendar-outage.test.ts`, against a stand-in for Google. Without the change nine of its ten fail, one for each kind of trouble; the tenth is `invalid_grant`, which worked before.

The whole suite ran once, and `check.sh` passes.

- **Page:** all 1,338 passed.
- **Server:** 730 passed, 4 failed. They are the four in `weather-conflicts.test.ts` that BUILD.md names, because the next weekday is New Year's Day.
- **Shared:** all 166 passed.

The server's tests ran with the port fix of `ad55fc4` (`ownPort.ts`), lent for that run. It isn't on this branch, so here a server test can still get another program's answer now and then.

**Not checked:** a real Google or Outlook calendar.

Nothing for the Updates page: people only notice that their calendar stays connected.
