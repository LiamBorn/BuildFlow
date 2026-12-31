# Safer sign-in

Built on 31 December 2026 by the chat `sign-in`. Look at it in Settings, Account, Security.

## What was built

- **Two-step sign-in.** You turn it on by scanning a square code with an app on your phone, or by typing a key into that app. It counts only after one code from the phone was right. From then on BuildFlow asks for a code after the password, after Google or Microsoft, and after a password reset.
- **Spare codes.** Eight of them, shown once, to copy or save as a file. Each gets you in once without the phone. You can make new ones, and then the old ones stop.
- **Changing the password while signed in.** The other devices are signed out, Macs have to be connected again, and a mail tells you about it. Somebody who signs in with Google can set a first password here.
- **Where you are signed in.** Browser, system and last use in plain words, with this one marked. One button signs one out, another signs out all the others.
- **No phone and no spare codes.** There is a slow way in. See "Lost phone" below.
- **The shared demo login** shows the page, but nothing on it can be changed. The server refuses it too.

## One thing in the task was not so

The task said to keep the phone's key encrypted "the way calendar keys are". Calendar keys were not encrypted then: they stood readable in the database, and `BUILDFLOW_SECRET` only signed cookies. So the phone's key got an encryption of its own (AES-256, with a key made from `BUILDFLOW_SECRET`). Without that secret the key is stored readable, and the Security page says so.

Calendar keys have the same encryption since later that day. The code for both is in `server/src/keyLock.ts`; see `calendar-keys.md` beside this file.

## What the user must set up

- **`BUILDFLOW_SECRET`** on the server: a long random text, set before launch and never changed after that. If it is lost or changed, codes from the phone stop working. Spare codes still work, and then two-step sign-in can be turned off and on again. Connected calendars have to be connected again.
- **Sending mail** must work. The warnings and the lost-phone link go by mail. Until it is set up they are only written to the server's log.

## Chosen without asking

- **Lost phone: three days.** You enter your password (or use Google), get a link by mail and press the button on it. Three days later you can sign in without a code, for one week, and two-step sign-in is turned off when you do. A mail goes out when the three days start, with a link that stops them. They also stop when you sign in with a code, when the password or the email changes, or from the Security page. *Why:* somebody who only has your password can't do it, and somebody who also reads your mail has to go unnoticed for three days. Letting an owner or us open the door sooner would mean that anybody who can fool one of us gets in.
- **Changing your email now asks for your password.** Before, somebody at an unlocked computer could have put in their own address, asked for a new password there and got around everything above. The old address gets a mail about the change.
- **Being signed out shows the sign-in page.** Until now the program quietly opened the demo, which looked as if all your work was gone. A window that is open on the Schedule goes there at once. On other pages it goes when you come back to the window, or within half a minute. The server refuses it at once in every case.
- **"Spare codes"** is the word on the pages.
- **Signing in again in the same browser** replaces its line in the list of devices.
- **Devices that were signed in before this change** stay signed in. They read "A device from before this list" until they are used again.
- **Turning it on doesn't sign out your other devices.** The page says so.
- **Limits.** Five wrong codes stop the codes for 15 minutes, for that login, whatever address they come from. The owner of the login gets a mail about it.

## Tried as somebody who wants in without the second step

| Tried | What happened |
| --- | --- |
| Every route of the program with only the first step done (121 routes, in a test) | All refused |
| The first-step cookie used as if it were a session | Refused |
| The same code twice, also at the same moment | Works once |
| The same spare code twice | Works once |
| 25 guesses sent at once, and guesses from other addresses | Stopped per login |
| Getting in with a password reset or Google | Asks for the code |
| Getting in with an invite sent to somebody who has two-step sign-in | Refused, in a test: an invite only makes new logins |
| Getting in with Microsoft | Read in the code only: it opens a session through the same one function as Google |
| Finishing a first step after the password was changed | Refused |
| Signing out somebody else's device | Not found |
| Copying the locked key of one login to another in the database | Can't be opened |
| Changing the email at an unlocked computer, then a password reset | **This worked. Closed, see above** |
| Changing the demo login | Refused |

What remains, on purpose:

- Somebody who can read your mail **and** goes unnoticed for three days gets in by the lost-phone way.
- Somebody who knows your password can keep the codes locked for 15 minutes at a time. You get a mail about it.

## Checked

In a real Chrome on a private copy with test accounts, driven by a script, with the pictures looked at by eye: a password, a spare code, a stand-in for Google, a reset and the lost-phone way with the clock moved three days on. Light and dark, at 1440, 768 and 390 px, with the keyboard alone, as Owner and Member, and in a workspace without jobs. No script errors, nothing cut off on these pages. A login made before the change was still signed in after it. The square code was read by macOS from a picture of the page. A new teammate's invite link was opened in the browser, but accepted by a request from the script, not by filling in the form.

With `?look=off` the Security page works and is in order, but it isn't finished there.

Tests: the whole suite ran once at the end, and `check.sh` passes.

- **Page:** 1,333 passed and 4 failed. All four were about the new style file, which didn't follow the look's own rules. It was corrected, and those tests pass now.
- **Server:** 712 passed and 5 failed. Four are the weather tests that fail on New Year's Eve without this work too. The fifth, in `desktop-inbox-live.test.ts`, got a "not found" for a page that exists. BUILD.md describes that as two chats testing at the same moment. Alone it passed three times out of three.
- **Shared:** all 166 passed.

Six older tests were adapted, because the pages they test changed: `server/test/api.test.ts`, and on the page `LoginPage`, `emailedLinks`, `aria-references`, `settings` and `welcome-routes`. The one with a new meaning: changing the email needs the password.

New tests: `server/test/sign-in.test.ts`, `server/test/sign-in-codes.test.ts`, `shared/src/squareCode.test.ts`, `client/src/settings/SecurityPane.test.tsx`, `client/src/onboarding/secondStep.test.tsx` and `client/src/tests/signed-out.test.tsx`.

## Not checked

- **A real phone app.** The codes match the published test values, and macOS reads the square code, but nobody has scanned it with Google Authenticator or an iPhone yet. Please do that once before launch.
- **The real Google and Microsoft.** Only a stand-in for Google was tried. Microsoft takes the same path, and was not tried.
- **Real mail.** The mails were read in the log.

## Found on the way, not changed

- Calendar keys stood readable in the database. Corrected since: they are encrypted like the phone's key (`calendar-keys.md`).
- The menu of Settings is cut off between about 700 and 900 px: "Workspace" stands half hidden beside "Account". The styles for it are older than this work.
- If a new password after a reset is refused as too weak, the link from the mail has to be asked for again.
- Somebody who is removed from a team keeps getting live changes in a Schedule that is still open, until it is loaded again.
- Somebody who signed up with Google and reset their password before this change counts as having no password until they set one again.
- The key of a signed-in session is stored as it is, not as a hash.

## For the history of changes

Everything that happens to a login goes through `reportSignInEvent` in `server/src/features/sign-in/events.ts`. Join with `onSignInEvent((event) => …)`. An event never holds a code, a key, a password or an address.

## For the Updates page

```ts
  {
    id: "safer-sign-in",
    date: "2026-12-31",
    icon: "roles",
    title: "Safer sign-in",
    summary: "Ask for a code from your phone each time you sign in. See where you are signed in, and sign a device out.",
    points: [
      "Turn it on in Settings, Security. You scan a square code with an app on your phone.",
      "Eight spare codes get you in when the phone isn’t there.",
      "You can change your password while signed in. Your other devices are signed out then.",
      "Changing your email asks for your password."
    ],
    link: { page: "settings", view: "security", label: "Open Security" }
  },
```
