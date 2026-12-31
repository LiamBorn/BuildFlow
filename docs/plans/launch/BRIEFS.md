# What each chat has to know

`BUILD.md` has the rules, `PLAN.md` the feature. This file has what isn't in either: what was found out while splitting the work, and where two pieces meet. Read your own part, and the parts it names.

## honest-site
The full brief was written on 2026-12-31 and is step 1 of the plan for everything a signed-out visitor sees: `Welcome…` in `client/src/App.tsx` (about lines 1036 to 18300), `client/src/landing/`, `MacDownloadPage.tsx`, their styles, pictures and films, sign-up texts and the mails the server sends. The settings half of step 1 is done (`41b3f72`).
- Check every claim against the program before keeping it, also on plan comparisons, templates, solutions, business sizes, the savings calculator, page titles and picture descriptions. Old addresses (`#…`) land somewhere sensible.
- The three films that still show the AI are filmed again with `record.mjs` and a scenes file of your own, none larger than the one it replaces.
- The button's text in one place ("Join the waitlist" becomes "Start free" on launch day). The Mac page is hidden, its code stays. On wide screens the big footer word lies over three links. The legal texts keep "Draft"; list each sentence you correct.
- The plan pages say what the plans hold: the numbers come from `plans`, which makes one table of them in `shared/`. Until it is there, don't invent any.
- A script follows every link on every public page, desktop and phone. The note lists what was removed, page by page.

## plans
- One table in `shared/src/plans.ts` with price, people and limits of each plan and add-on; server, Settings and later the public pages read it. Where today's pages disagree, take what most of them say and list the rest in the note. TimeCard gets its price ($8) in the payment system too, by a setting like the others.
- **Nothing may lock while payments aren't set up** (`isBillingConfigured()` is false): the user's own workspace is long past 14 days. When payments are switched on, every workspace that exists gets 14 fresh days from that moment.
- After the free days: reading, downloading, paying, moving to Free, deleting, signing out and one's own preferences go on; other changes are refused by the server in one place (beside the rights check, by capability, not route by route), and the page explains it before somebody has typed anything. Never delete or hide data because of a plan. More than 5 people on Free: nobody is thrown out, no new ones come in.
- Picking a paid plan in Settings goes through the payment page. The free days are 14 for a second workspace too (`WORKSPACE_TRIAL_DAYS`).
- "Take my data along" and "Delete" come from `your-data`: leave a place for them and don't show what isn't there yet.

## history
- Every way to change something has to be caught, also the ones other chats are adding at the same time. Think about writing it down at the database itself (triggers) before adding a line to every route: a list of routes forgets one.
- Who did it comes from the login; the server's own changes (weather, sample data, a new workspace) are named as that, and filling a workspace with sample data is one line, not hundreds.
- Every save writes the whole database file (sql.js), so the history must stay small: short values, no pictures, and a limit with old lines falling off. Say the limit in the note and on the page.
- Undo only where nothing newer would be lost, by the same functions and rights as the change itself.
- A settings page of its own, "History" under Admin (the page "Security" belongs to `sign-in`), and the project's own part on the project. Everybody who may see a project sees its history; the whole list is for the Owner and Admins.
- One function others can call for things that aren't a row in a table (a sign-in, a sent text).

## sign-in
- The settings page is `security`. Second step with an app on the phone (six digits, made with Node's own crypto), backup codes, the secret kept the way calendar keys are kept. The square code to scan is drawn by code of our own: no package, no outside service.
- Change your password while signed in (the old one is asked, the other devices are signed out). A list of devices with the last use, and a button to sign the others out. The Macs in "Devices" are something else: link to them.
- Applies to password and Google or Microsoft logins, and to a password reset: the second step is still asked. The shared demo login can't be changed by anybody. Limits on tries, as for signing in. Somebody without phone and codes: say what they can do, and build that way.
- Report every such event through one function of your own, so that it can be joined to `history` when both are put together.

## your-data
- One file with everything of the workspace (tables as CSV and the photos, packed without a package), for the Owner; one's own data for everybody. Deleting an account and deleting a workspace, with days to change one's mind, really gone afterwards, also from the backups after their time; the note says when.
- A place for photos and files on the server's disk instead of inside the database, with the old photos moved over without losing one. `daily-log` and `files` build on it.
- Backups: bringing one back is tried by a test and by hand, with the steps written down in plain words. An error page instead of a white screen, a note to the user when something breaks or the server restarts by itself, visitor counts without cookies.

## lists
- Crews, projects and materials from CSV and Excel, on their pages and as a settings page `import`. Reading Excel without a package: an .xlsx is a zip of XML, Node can unzip and `fast-xml-parser` is installed. Schedules stay with the window that is there (`ScheduleImportDialog`).

## week
- Copy a week, on Month, with a warning when a crew would be booked twice, and one Undo. Bookings follow the working days and holidays of the workspace.
- The workspace's time zone (Settings, General) decides what "today" is, on the server too.
- "Small things" in the plan, the two date fixes on `claude/variance-date-fix` and `claude/peaceful-montalcini-df4939`, and the four weather tests that fail before a holiday.

## share
- Page `publicSchedules` in Settings and a button on the project. The link can't be guessed, ends when the user says so, and shows nothing that wasn't chosen: check what the server sends, not only what the page draws. Not found by search engines.

## send
- Phone numbers on crews, `sendSms` in `server/src/notify.ts` (it writes to the log until Twilio is set up), mail or a link to copy until then. The page a crew opens works on a small phone, without a login, in bright sun. STOP is respected. Never a text at night.

## notify
- After `send`, because "phone" means a text. Page `notifications` in Settings. Every mail has a link that stops that kind with one press, without a login. Quiet hours follow the workspace's time zone (`week`).

## daily-log, files
- After launch, as the plan says. Both need the place for files from `your-data`.
