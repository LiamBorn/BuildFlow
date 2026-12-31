# honest-site: the public pages say only what is true

Every sentence, number, picture and button on the public pages was checked against the program. What isn't true came out. What was half true was written again. Old addresses all still lead somewhere.

## What you have to do

| What                                                      | Where                                                             | Why                                                                             |
| --------------------------------------------------------- | ----------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| Choose one address for questions, and how fast you answer | `HELP_EMAIL` and `HELP_REPLY_TIME` in `client/src/landing/cta.ts` | Until then the pages point to the contact form and promise no time.             |
| Make sure somebody reads the contact form's mail          | `SALES_EMAIL` on the server                                       | Without it, messages go to `sales@buildflow.com`, a mailbox that may not exist. |
| Have a lawyer read Privacy, Terms and Security            | the three pages keep their "Draft" note                           | I corrected what isn't true today. I can't say what the law needs.              |
| Put your real web address in the page's head              | five lines in `client/index.html` that say `buildflow.com`        | Search engines and shared links use it. It has to be the address you own.       |

**On the day you open,** change one line in `client/src/landing/cta.ts`: `MAIN_CTA = { label: "Start free", hash: "#create-account" }`. Every main button on every page changes with it. The same file has the switches for the Mac page and for the Google and Outlook calendars.

## The price of Business: decided

Business was $48 a person. It holds Pro ($20) and TimeCard ($8), which cost $28 bought apart, so it sold the same for $20 more. **The user decided on 31 December 2026: $25, or $20 paid by the year.** The public pages say so, and that it is $3 less than the two apart. A test keeps Business from ever costing more than its parts again.

The program's own table (`shared/src/plans.ts`), its test, the pretend payment service and the price list in `docs/plans/launch/notes/plans.md` say the same since commit `5b951e2` on `claude/recastable-redesign-fca6ef`.

Still to do, when the payment account is made: Business is $25 a month and $240 a year there. What is really charged is the price stored in that account.

No plan is marked "recommended" any more.

## What went, page by page

Ask for anything back: it is all in the version before (`git show 97b2d1b:client/src/App.tsx`).

**Whole pages.** The old address of each one still works and opens the page on the right.

| Page that went                         | Why                                    | Its address now opens                          |
| -------------------------------------- | -------------------------------------- | ---------------------------------------------- |
| Customers                              | invented companies, quotes and results | About                                          |
| Customer reviews                       | invented reviews and stars             | About                                          |
| Careers, and the job application       | no such jobs                           | About                                          |
| Partners                               | no partners                            | Contact                                        |
| Live map (two pages)                   | there is no map                        | Field updates; the solution page for the field |
| Tonnage tracking                       | not in the program                     | Materials                                      |
| Route optimization                     | not in the program                     | Crew scheduling                                |
| Schedule suggestions, crew suggestions | the program warns, it doesn't suggest  | Crew scheduling                                |
| BuildFlow for Mac                      | hidden, its code is kept               | Overview                                       |

**On pages that stay**

- **Front page:** the two empty quote cards ("A customer's words go here"). The moving row still names trades, not companies.
- **Waitlist:** the invented number (it started at 2,137), the date that had passed, "early access" and "founding-member pricing". The real number shows by itself once 100 people have joined.
- **Overview:** the slides that said "Image placeholder", the video dialog and the made-up figures.
- **About:** six invented people with titles, the figures ("1.4M+ crew assignments", "50+ regions", "62% fewer"), and a history that told of route planning and maps.
- **Plans:** "who grows with this plan" with invented firms, and every feature the program doesn't have. The comparison now lists what is the same in all plans and the little that isn't.
- **Compare plans:** the button that went straight to paying. It now does what every main button does. `startPlanCheckout` in `client/src/billing.ts` isn't called by any page any more; I left it for the `plans` chat.
- **Solutions and company sizes:** written again. The invented results and the savings calculator are gone.
- **Integrations:** the logos and everything but Primavera P6 and Microsoft Project files, crew calendar links, the weather, and your own Google or Outlook calendar (marked as not switched on yet).
- **Templates:** only what the program sets up for each trade.
- **Updates:** the form to subscribe, and entries for things that don't exist. The server can still take a subscription (`/api/updates/subscribe`); no page asks for one.
- **Help center:** all of it (an academy, consultants, a community, "37% fewer", "$3,000+ a day", single sign-on, an audit log). Written again, see below.
- **Footer:** twelve copies became one.

**Files that went,** after checking that nothing uses them: `client/public/demo-poster.jpg`; the style files `careers-redesign`, `customers-redesign`, `apply-redesign`, `reviews-redesign`, `reviews-page`, `map-field-ops-redesign`, `help-redesign` and `help-center-page`; about 5,500 lines of styles inside other files.

## What was corrected

- **Five product pages** had a button that said "Join the waitlist" and opened the sign-up form. It now opens the waitlist.
- **The Updates page** had no footer. It has one.
- **The contact form** is sent with the Enter key too. Before, only a press on the button did it.
- **"Show me one by one"** on the product pages did nothing for people who set their device to show less motion. Now each press shows the next card.
- **The footer's big word** lay over three links on wide screens, so they couldn't be pressed. They can now.
- **What shows when the address is shared:** a new picture. The old one said "real time" and "Field ops" and named an address that isn't ours.
- **Page titles and descriptions** in the page's head, and the one phones use.
- **Emails the server sends:** joining the waitlist, the day it opens, the updates list, and the answer to the contact form. Gone: early access, special prices, "a specialist within one business day", "unsubscribe from any of these emails" (there was no way to).
- **The plan advice when signing up** goes by how many people there are: up to 5 Free, up to 50 Pro, up to 200 Business, more than that Enterprise. Before, it sold features the program doesn't have. I chose this rule without asking.

## The help center

Six topics: Your first week (four steps with pictures), For crews on a phone, Prices in plain words, Your data, What works with BuildFlow, Getting help. Each has an address of its own, such as `#help-center/first-week`. The texts are in `client/src/landing/helpTopics.ts`.

Add these when they are in the program:

- signing in with a second step (`sign-in`), under Your data
- who changed what (`history`), under Your data
- what happens when the free days are over (`plans`), under Prices
- "Take my data along" and "Delete" (`your-data`). Four answers change: everything at once, deleting the workspace, removing the samples, getting something back
- Google and Outlook calendars, once they are set up: `ACCOUNT_CALENDARS_ON`
- the help address and the reply time: they appear by themselves

## Every public place that shows a plan number

All of them come from the top of `client/src/landing/plans.ts`: $0, $20, $25, 20 % off for a year, 5 people on Free, 14 days, TimeCard at $8. When `shared/src/plans.ts` is there, those few lines read from it and the rest follows.

- the front page's plans
- Plans overview: cards, comparison and questions
- Free, Pro, Business and Enterprise pages
- Compare plans
- the solution pages for start-ups, small and large companies
- Help center, "Prices in plain words"
- Sign-up: the add-on step (its "$8" is written in `App.tsx`, near line 877), the plan step, and the advice in `recommendPlan.ts`

Two things to compare with the `plans` chat: the first workspace gets the 14 free days the pages name, but each further one gets 7. And paying by the year can't be chosen inside the program yet, only by the month.

## Legal pages: each sentence corrected

All three keep the "Draft" note.

**Privacy**

- "BuildFlow, Inc." is now "BuildFlow". I found no company of that name.
- "applies to buildflow.com" is now "this website".
- What is collected: one cookie, for signing in; the internet address, to limit attempts; photos and time cards were missing.
- Taken out: sending "updates you've asked for", and the sentence on training models.
- Who gets data: hosting, email and card payments. Added: the weather service gets the places of your projects; Google (fonts) and Unsplash (photos) see a visitor's internet address; your own calendar is only read.
- Cookies: no analytics. One cookie, and a visitor who never signs in gets it too (see "Seen in the program").
- How long data is kept: there is no delete button, so it says to write to us.
- Taken out: encryption of stored data and round-the-clock monitoring. It says what is in place.
- The `privacy@` mailbox (twice) is now the contact page.
- Taken out: "standard contractual clauses". Changes are announced by email, not "in the app".

**Terms**

- "BuildFlow, Inc." as above.
- The free days don't turn into a paid plan by themselves: no card, and an Owner picks.
- Export is CSV lists. "A limited time to export, then we delete" is now "export before you stop".
- What works with it, how changes are announced, and the `legal@` mailbox.

**Security:** the whole page is new. It says how passwords are kept, the limits on sign-in tries, who may do what, that each company's data is apart, how calendar links work, and "What we don't have yet". Taken out: US data centers with SOC 2 and ISO 27001, TLS 1.2+ and AES-256 with key vaults, two-step sign-in for employees, scanning, monitoring and audit logs, encrypted backups and recovery drills, independent testing.

**I left these, and don't know if they are right:** the law of Delaware and its courts, "operated from the United States", the age of 18, and that fees aren't paid back.

## Pictures and films

- All pictures of the program are new, taken from the demo with made-up jobs. The scripts are in `docs/plans/launch/tools/honest-site/`: `stills.mjs` takes them, `scenes.mjs` films, `shrink.py` makes them small, `share.mjs` makes the sharing picture, `film30.swift` writes a film's file. Run them again when the program looks different.
- Three films were made again because they showed the AI: the front page's, "Plan", and "Weather and warnings".
- The filming tool `docs/plans/recastable-look/tools/record.mjs` isn't mine. I changed one line in it: a film taken at a finer scale came out too small.
- For the pictures the dates stand two weeks later, so that no holiday lies in the week. The team's hours, one weekly summary and one report are made up, because the demo has none.
- Not taken again: the films for the field, resources and workspace. They show an older look, and nothing that isn't there.
- `platform-workspace-4.webp` isn't shown while the calendars are off.

## Seen in the program, not changed

These aren't on the public pages, so I left them. Most deserve a small fix:

- Projects shows "+2 vs last month" and "+6%". Both are always the same.
- A notification says "with delayiqed status". The badge says "DelayIQed".
- Field Updates shows an assumed percentage as if somebody had reported it.
- A delay can't be changed or closed once it is written.
- People in Settings can't remove a real member.
- Links between jobs become notes when a schedule file is brought in.
- The plan cards in Settings promise things that aren't there.
- A workspace starts with sample jobs, but "Remove sample data" doesn't appear for them. They have to be deleted one project at a time.
- A crew's calendar link can't be renewed when it falls into the wrong hands.
- **Opening any public page signs the visitor in to the demo,** without asking. So everybody gets the sign-in cookie, and one office can open 30 pages in 15 minutes before the demo is refused for a while. It would be better to do it only when somebody presses "Open the demo". A lawyer may ask about it. I didn't change it, because the `sign-in` chat works on the same lines.
- Settings › Devices still has a link to the Mac page. It now opens the overview.
- The weather service is free only for non-commercial use.
- The address that gets the feedback is fixed in the server's code when `FEEDBACK_EMAIL` isn't set, and it is a personal one.

## What was checked

- **Every link:** `docs/plans/launch/tools/honest-site/links.mjs` opened all 58 addresses, the old ones too, at 1440 and at 390 wide. It looked at about 1,390 links and pressed about 1,100 buttons and links at each width, and the front page's and the footer's at 1920. No dead end and no script error.
- **Every picture:** `covers.mjs` looks for a picture that lies over words, at 1440, 1024, 768 and 390. It finds none. It is there because one did, on the front page under "Scheduling and dispatch".
- **By hand, in a browser:** joining the waitlist, the contact form (by mouse and with Enter), the start of the sign-up, the menus and the help with the keyboard only, 14 pages at 768 and 1920, in the dark setting, and in the look before (`?look=off`), and signed in as an Owner, as a Member, in an empty workspace and in the demo. In the dark setting the public pages stay light, as before.
- **The whole suite:** the page's 1,382 tests and the shared 162 pass. On the server 678 pass and five failed. Four are the New Year's tests in `weather-conflicts.test.ts` that failed before and that the `week` chat corrects. The fifth, in `desktop-inbox-live.test.ts` ("seen and read, from the Mac"), lost its connection while the Mac was busy. Alone it passes, three times out of three.
- **Types, lint, styles and formatting** pass.

**Not checked:** a real phone or tablet, Safari and Firefox (all of it was Chrome), a screen reader, and emails in a real mailbox. No mail was sent.

## For the Updates page

```ts
  {
    id: "a-help-center-for-today",
    date: "2026-12-31",
    icon: "guide",
    title: "A help center for today’s BuildFlow",
    summary: "The help is written again: your first week in four steps, BuildFlow on a phone, prices, your data, and what works with it.",
    points: [
      "Your first week shows each step with a picture.",
      "The public pages now show the program as it is, with new pictures and films.",
      "The Security page says what is in place, and what isn’t yet."
    ]
  },
```
