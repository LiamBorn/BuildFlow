# Locked calendar keys

Built on 31 December 2026 by the chat `calendar-keys`, on top of `sign-in`.

## What was built

- **The two keys of a connected calendar are encrypted in the database**, the way the phone's key of two-step sign-in is: AES-256, with a key made from `BUILDFLOW_SECRET`, tied to the login. The code for both is in `server/src/keyLock.ts`. What is special about calendars is in `server/src/calendarKeys.ts`.
- **Calendars connected before this keep working.** The first time anybody's calendar is read, connected or disconnected with `BUILDFLOW_SECRET` set, all keys that still stand readable are locked.
- **A lost or changed `BUILDFLOW_SECRET`** counts as not connected. The Meetings panel says: "Google Calendar is no longer connected, because BuildFlow can't open the key it had saved. Please connect it again." The server's log says it once, without the key. With the right secret back, the calendar works again by itself.

## Good to know

- **Overwriting a key isn't enough.** SQLite leaves the old text standing in the free space of its file, and long keys like Outlook's could still be read there. So the file is written anew once (`VACUUM`), right after old keys were locked. The tests look at the bytes of the file and not at the table.
- **Without `BUILDFLOW_SECRET`** the keys are kept readable, marked `open:`. In production the server says so when it starts.

## What the user must set up

- **`BUILDFLOW_SECRET`**, before launch, and never changed after that. It is the same one two-step sign-in needs.

## Not done

- **Backups made before this** still have the old keys readable in them. The program keeps the newest 20 and deletes older ones, so they go with time. Whoever wants them gone at once deletes those files, or disconnects and connects the calendar again after taking BuildFlow's access away at Google or Microsoft.
- **The phone's key has the same leftover**, in one case only: when two-step sign-in was turned on without `BUILDFLOW_SECRET` and the secret was set later. The key is locked at the next code, but its old text can stay in the file. Nobody is in that case if the secret is set before launch.
- **Only these keys are encrypted by the program.** The rest of the database is as safe as the disk it is on. The public site says that all data is encrypted with AES-256; that depends on the server's disk and isn't settled by this.

## Checked

- **On a private copy** with a key locked under another secret: the message in the Meetings panel, at 1440, 768 and 390 px, light and dark. Nothing cut off, no sideways scroll.
- **Not checked:** a real Google or Outlook calendar. The tests use a stand-in for Google, with keys as long as Outlook's.

New tests: `server/test/calendar-keys.test.ts`, and one in `client/src/tests/meetings-panel.test.tsx`. Without the step that writes the file anew, three of the new tests fail, as they should.

The whole suite ran once, and `check.sh` passes.

- **Page:** 1,337 passed, 1 failed: a test in `settings-panes.test.tsx` ran out of time. Alone it passed three times out of three.
- **Server:** 716 passed, 8 failed. Four are the weather tests that fail on New Year's Eve without this work too. The other four, in `sign-in`, `status-snapshot-writes` and `weather.test.ts`, got a "not found" for pages that exist or a broken connection, which BUILD.md describes. Alone those files passed three times out of three.
- **Shared:** all 166 passed.

Nothing for the Updates page: nobody sees a difference.
