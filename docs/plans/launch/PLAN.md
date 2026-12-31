# Launch plan for BuildFlow

Private page with the clips: https://claude.ai/artifact/HCwsYByhGnnfe4wRthgNNv

Status: a plan. Nothing here is built. The user asked for it on 2026-12-30: new features or topics before going live, what needs to be set up, and what must be added or changed.

This file and the page are made from `tools/launch.mjs` by `tools/page.mjs`: change that, not this file.

## In short

- The program works. Three things stand between it and launch: some of what it says isn't true, ten outside things need setting up, and eight features (★) are worth adding first.
- The untrue parts are on the public site now, so they go first.
- What takes longest is outside BuildFlow: the lawyer, Google's check, and the text messages.

## The order

1. **Make it honest** (Me, then you publish). Take out the claims nothing backs up, hide the settings that do nothing, turn the false security switch off. This is online now, so it goes first.
2. **Start what takes time** (You). Web address, email, Stripe, lawyer, the Google check and the text messages. These can run while I build.
3. **Make it safe** (Me). Plans and limits, download and delete, backups that were tried, a note when something breaks.
4. **Add the 8 starred features** (Me). One after the other, each tested and shown to you before the next.
5. **Try it with 3 to 5 real companies** (You, with my help). Two real work weeks each. Fix what stops them. Ask if you may quote them.
6. **Open the doors** (Both). Go through the last check, change the button to “Start free”, publish, and write to the waitlist.

## Change first: what isn't true

- **The waitlist** (on the public site, 2026-12-30). Says 2,137 builders are in line, that BuildFlow launches September 21st, and that it is already live. The 2,137 is typed into the code. The public site's own count is 0, and September 21st is over. **Do:** Show no number, and a new date or none.
- **Customers and reviews** (on the public site, 2026-12-30). 12 companies, quotes with names, and numbers such as 12,000+ crews a week and 38% faster. BuildFlow hasn't launched, and I found nothing behind any of it. The US has a rule against made-up reviews, with fines. **Do:** Take the pages away until real customers say something. [Source](https://www.ftc.gov/news-events/news/press-releases/2024/08/federal-trade-commission-announces-final-rule-banning-fake-reviews-testimonials)
- **Investors and partners** (on the public site, 2026-12-30). “Alongside top VCs”, with techstars, Sequoia, Stripe, AWS and four more. Two more pages show Microsoft, Oracle, Procore, QuickBooks and others the same way. They have no tie to BuildFlow that I could find. **Do:** Take the names away.
- **Integrations** (on the public site, 2026-12-30). “Real-time, two-way sync” with QuickBooks, Procore, Slack and more. What exists: P6 and Microsoft Project files, crew calendar links, weather, and reading Google and Microsoft calendars once they are set up. **Do:** List only those.
- **Security** (on the public site, 2026-12-30). A SOC 2 audit “in progress” and single sign-on with Okta. I found neither in the program or the notes. **Do:** Say only what is there: scrambled passwords, rights for each role, limits on sign-in tries.
- **Features that aren't there** (on the public site, 2026-12-30). Pages for a live map (sold for $12), route optimization, tonnage tracking, and suggestions made by AI. None of them is in the program. **Do:** Take the pages and the add-on away.
- **Careers** (on the public site, 2026-12-30). 80+ people in 20+ states, a 4.8 team rating, and open jobs. I found nothing behind this either. **Do:** Take the page away.

### 34 settings that do nothing

Two-factor authentication stands on, with nothing behind it. The rows are in `client/src/App.tsx` (SettingsPage: `selectControl`, `actionButton` and the `SettingsToggle`s that only hold page state).

- **Security:** Two-factor authentication, Session timeout, Audit log. Two become real, one goes.
- **Notifications:** Desktop digest, Field push alerts, Weekly summary. Become real.
- **Import:** Schedule spreadsheet, Project list, Material catalog. Become real.
- **Public schedules:** Links, End date, Visible details. Become real.
- **General:** Time zone, Production week. Time zone becomes real, the other goes.
- **People:** Seat management, Invite approvals, Default role. Seats become real, the others go.
- **Preferences:** Theme, Language, Number format, Text direction, Enter for a new line, Week starts on Monday, Schedule alert summaries, Default landing page. Alert summaries move to Notifications, the others go.
- **Mail & Calendar:** Calendar sync, Reminder window, Email replies. Go for now.
- **Connections:** Maps provider, Accounting export, Document storage. Go for now.
- **Teams:** Default team, Team directory, Crew visibility. Go for now.

## New features

### 1. Send crews their day ★

- **Where:** Schedule
- **What it does:** One press sends each crew lead a text: where, when, what to bring. They press Got it, and you see who has seen it and who hasn't.
- **Today:** Crews have to open BuildFlow or a calendar link. A crew has no phone number in BuildFlow yet, only the name of its lead.
- **Needs:** Phone numbers on crews, and a text service (set-up 5). Until that is approved it can go out by email or a link you copy.
- **Size:** Large
- **Clip:** `videos/send.mp4`

### 2. Share a job with the customer ★

- **Where:** Projects
- **What it does:** A page your customer opens from a link: how far it is, the dates, what comes next, and the photos you choose. No account, and nothing they can change.
- **Today:** Settings has a Public schedules page with three controls. None of them does anything.
- **Needs:** Nothing from outside.
- **Size:** Medium
- **Clip:** `videos/share.mp4`

### 3. Bring in your lists ★

- **Where:** Crews, Projects, Inventory
- **What it does:** Drop in an Excel or CSV file. BuildFlow matches the columns, tells you what is missing, and adds everything at once.
- **Today:** Schedules from Primavera P6 and Microsoft Project can come in. Crews, projects and materials have to be typed one by one.
- **Needs:** Nothing from outside.
- **Size:** Medium
- **Clip:** `videos/lists.mp4`

### 4. Copy a week ★

- **Where:** Month
- **What it does:** Copies a week's jobs and crews to the next one, or to a week you pick. It warns you if a crew would be booked twice, and Undo takes it back.
- **Today:** Every booking is made again by hand.
- **Needs:** Nothing from outside.
- **Size:** Small
- **Clip:** `videos/week.mp4`

### 5. Choose what you hear about ★

- **Where:** Settings, Notifications
- **What it does:** Email, phone or off for each kind of alert, and quiet hours at night. Every email gets a working link to stop it.
- **Today:** Alerts go to everyone in the workspace. The three switches in Settings do nothing, and the emails have no way to stop them.
- **Needs:** Email that really sends (set-up 2).
- **Size:** Medium
- **Clip:** `videos/notify.mp4`

### 6. History of every change ★

- **Where:** Projects, and Security in Settings
- **What it does:** Who changed what and when, with the old and the new value, and Undo where that is possible.
- **Today:** Settings has a View log button that does nothing. Changes aren't written down, so nothing from before this is built can ever be shown. That is why it belongs before launch.
- **Needs:** Nothing from outside.
- **Size:** Medium
- **Clip:** `videos/history.mp4`

### 7. Safer sign-in ★

- **Where:** Settings, Security
- **What it does:** A second step with your phone, a way to change your password, and a list of your devices with a button to sign the others out.
- **Today:** The switch for this stands on, and nothing is behind it. While signed in, nobody can change their password.
- **Needs:** Nothing from outside.
- **Size:** Medium
- **Clip:** `videos/signin.mp4`

### 8. A clear end to the free days ★

- **Where:** When the 14 days end
- **What it does:** On day 15 people can still read everything, and pick a plan to change it again. Paying, moving to Free, taking the data along or deleting it are all on one page.
- **Today:** Nothing happens when the free days end: everything goes on working without paying. Plans can also be picked in Settings without paying, and their limits aren't checked.
- **Needs:** Payments (set-up 3).
- **Size:** Medium
- **Clip:** `videos/trial.mp4`

### 9. Daily log

- **Where:** Field Updates
- **What it does:** The day's log fills itself in from what the crews already sent: weather, people, hours, progress, hold-ups and photos. You add a line, sign it, and save it as a PDF.
- **Today:** The pieces are all in BuildFlow, on four different pages.
- **Needs:** A proper place for photos and files (set-up 7). Good first update after launch.
- **Size:** Medium
- **Clip:** `videos/log.mp4`

### 10. Files and people on a project

- **Where:** Projects
- **What it does:** Drawings, permits with their end dates, contracts only admins can see, and the phone numbers of the customer, the architect and the inspector.
- **Today:** A project holds a name, an address and dates. No files and no contacts.
- **Needs:** A proper place for photos and files (set-up 7). Good second update after launch.
- **Size:** Large
- **Clip:** `videos/files.mp4`

### Later, without a clip

- **Works without a signal** (Large). Field updates are kept on the phone and sent when the signal is back. BuildFlow can also be put on the home screen.
- **Spanish for the crews** (Medium). The page a crew gets by text, in English or Spanish.
- **Job templates** (Medium). Save a job with its phases once, use it for the next one.
- **Hours for QuickBooks** (Medium). The approved hours as a file QuickBooks can read.
- **Change orders and costs** (Large). What was agreed, what was added, and what the job costs so far.
- **Safety papers** (Medium). Certificates with their end dates, and a sign-off for safety talks.
- **Punch list** (Medium). What is left to fix before a job is done, with photos.
- **Live map of vehicles** (Large). Needs trackers in the vehicles. It is sold as an add-on today and doesn't exist, so it comes off the pages first.

### Topics the site and the help need

- **Your first week.** Crew, project, job, booking: four steps with pictures.
- **For crews on a phone.** How to read the day and send an update.
- **Prices in plain words.** What is free, what is paid, and how to stop.
- **Your data.** Where it is, who can see it, how to take it along or delete it.
- **What works with BuildFlow.** Only what really works: P6 and Microsoft Project files, crew calendar links, Google and Microsoft calendars, weather.
- **Getting help.** One address that somebody reads, and how fast you answer.

## Set up

The user makes the accounts and types in the keys. Never see or handle their values.

1. **Your web address** (You). BuildFlow writes buildflow.com everywhere, in links and in emails. If it isn't yours, pick another and I change it in one go. Wait: Same day, if the address is free.
2. **Email** (Both). A service that sends BuildFlow's emails from your own address, and mailboxes that someone reads: hello, sales, support, privacy, security, legal. Without it, nobody can confirm an email, reset a password or get an invite. Wait: A few days, so the mail doesn't land in spam.
3. **Payments** (Both). A Stripe account with your bank details, and five prices: Pro and Business by month and by year, and TimeCard. The code for it is ready. An accountant should say where you owe sales tax. Wait: Depends on Stripe's check of your company.
4. **Google and Microsoft** (Both). Keys for “Sign in with Google” and for reading calendars. Google checks programs that read calendars. Until then only 100 new people can connect, and they see a warning. Wait: Google says 3 to 5 working days on one page, and up to several months on another. [developers.google.com](https://developers.google.com/identity/protocols/oauth2/production-readiness/sensitive-scope-verification) [support.google.com](https://support.google.com/cloud/answer/7454865)
5. **Text messages** (You). A Twilio account, and a registration that US phone companies ask for. One-time fees of about $19 to $59, then about $1.50 to $10 a month, plus a little for each text. Wait: Up to about 4 weeks. [twilio.com](https://www.twilio.com/en-us/phone-numbers/a2p-10dlc) [help.gladly.com](https://help.gladly.com/docs/toll-free-number-verification-and-a2p-10dlc-registration-process.md)
6. **Weather** (You). The weather service is free only for programs that don't earn money. The paid plan was announced at $29 a month; look at today's price. Wait: Same day. [open-meteo.com](https://open-meteo.com/en/pricing) [openmeteo.substack.com](https://openmeteo.substack.com/p/api-subscriptions-for-commercial)
7. **The server** (Both). Publish the new version (the public one is from September). Set the secret keys. Move photos out of the database to a place for files. Keep backups somewhere else, and once really bring one back to see that it works. Wait: No waiting.
8. **Someone who watches** (Me). A note to you when BuildFlow is down or a page breaks, an error page instead of a white screen, and visitor counts without cookies. Wait: No waiting.
9. **Lawyer and company** (You). Privacy, terms, security and data texts read by a lawyer. A company, a bank account and insurance, if you don't have them. Ask whether the name BuildFlow is free to use. Wait: Depends on the lawyer. Start early.
10. **The Mac app** (You). It isn't signed by Apple, so a Mac warns people not to open it, and it still uses the AI. I would leave it out of the launch and hide its page. Wait: None, if it stays out.

## Also change before launch

### Money

- Check the limits of each plan. Nothing checks them today.
- Picking a plan in Settings must go through the payment page.
- TimeCard costs $8 on the page, and has no price in the payment system.
- The free days are 14 everywhere, but 7 for a second workspace. Make them 14.
- “Free” is a plan and also a 14-day trial. Pick one (decision 3).

### Accounts and data

- Download everything in one file, and delete the account or the workspace. The privacy page already says people can ask for both.
- Make “today” follow the workspace's time zone. The server uses its own clock, so in the evening it can already be tomorrow.
- Feedback goes to a personal address unless one is set. Set one, and take the personal one out of the code.

### Front page

- “Join the waitlist” becomes “Start free” on launch day.
- Three product films still show the AI that was taken out. Film them again.
- Fill or remove the empty quote cards and the slides that say “Image placeholder”.
- The help pages describe an older BuildFlow. Write them again for the new design.

### Law

- Every legal page says “Draft, not yet in effect”. They need a lawyer, then I take the note off.

### Small things

- Texts like “0.3days” and “1 entries this week”.
- TimeCard's sample week is from January 2026.
- The font you pick is forgotten after a reload.
- Two small finished fixes for dates wait on branches of their own.
- Check Safari, Firefox, a real iPhone and a real Android phone. Only Chrome is checked.

## The last check

- [ ] A stranger can sign up, confirm the email, and book a first week without help
- [ ] An invited teammate gets the email and sees only what their role may see
- [ ] Paying works with a real card, and so do stopping and getting money back
- [ ] Day 15 does what the page says
- [ ] A crew lead gets the text on a real phone and can press Got it
- [ ] A deleted account is really gone, and the download has everything in it
- [ ] Yesterday's backup was brought back on another machine
- [ ] You got a note when the server was stopped on purpose
- [ ] No page says anything that isn't true
- [ ] The legal pages are read by a lawyer and no longer say Draft
- [ ] It works in Safari, Chrome, Firefox, on an iPhone and on an Android phone
- [ ] Someone reads the support mailbox every day

## Decisions

1. **Which features?** ★ The 8 with a star, then Daily log and Files as the first two updates. Or: All 10 before launch. It takes longer, and photos and files need their new place first.
2. **Is buildflow.com yours?** ★ If yes, use it. If not, pick a name before anything is printed or registered.
3. **What is free?** ★ 14 days of everything, then Free for up to 5 people. This is what most of the pages already say. Or: Only 14 days, and then paid.
4. **Who may come in first?** ★ 3 to 5 companies you know, then everyone. Or: Everyone at once.
5. **Where does it run?** ★ Stay where it is for the first customers. It is one machine, so look again when there are many. Or: Move before launch.

## Making the clips and the page again

The clips are drawn inside a private copy of the program (`tools/mock.mjs` adds the new panels and buttons to the real pages) and are too heavy for git.

1. Start a private copy: its own database and API, and a build of the client served next to it. Never the copy on ports 5173 and 4300.
2. `SCENES="$PWD/docs/plans/launch/tools/scenes.mjs" VIDEOS="$PWD/docs/plans/launch/videos" STATE=<signed-in state> BASE=<its address> node docs/plans/recastable-look/tools/record.mjs send` for each of: send, share, lists, week, notify, history, signin, trial, log, files. `--peek` first shows a few frames.
3. Take a poster from each clip into `posters/<id>.jpg`, and pictures of the public pages into `posters/still-<name>.jpg`.
4. `node docs/plans/launch/tools/page.mjs`, then publish `page/index.html` with `videos/` and `posters/`.
