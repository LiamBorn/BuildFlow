# Plans, the free days and paying

Built by the chat `plans`, 31 December 2026. Nothing here is switched on yet: without a payment account everything stays open and nothing ends.

## What was built

- **One table of plans** (`shared/src/plans.ts`): price, people and contents of Free, Pro, Business, Enterprise and TimeCard. The server, Settings, the window of day 15 and the Upgrade menu read it. Change a price there and in the payment account, nowhere else.
- **14 free days for every workspace**, a second one too. They start when the workspace is set up. Settings › Billing says how many are left, and so do the Upgrade menu, Home and the list of workspaces. No window and no line on the page before they are over.
- **After them, with no plan picked:** reading, downloading, paying, going to Free, removing people, handing over, deleting, signing out, feedback and one's own preferences go on. Every other change is refused by the server in one place (`server/src/features/plans/lock.ts`), by what a route is allowed to do and not by its address. A route somebody adds later is refused until they decide otherwise; `server/test/plan-lock.test.ts` walks all of them.
- **The page says it first:** a window on day 15 (once, and it can be closed), a line at the foot of every page, and the same line inside every window that edits something, before anybody has typed.
- **People are counted** when inviting, when sending an invite again and when joining. Nobody is ever thrown out and nothing is ever hidden. The People page and the invite page say when it is full.
- **Picking, changing, ending and keeping a plan** in Settings › Billing. Paying, changing the price and ending are confirmed on the payment service's own page, and the way back says what happened: bought, changed, ends on a day, nothing was changed, or the bank hasn't answered yet.
- **Payments off → on:** as long as anything is missing (key, webhook secret or one of the four plan prices) nothing locks and nothing threatens to. The moment all of it is there, every workspace gets 14 fresh days, however old it is.

### Put right on the way

- Any Owner could open another customer's bills by sending that customer's email or number.
- Enterprise and TimeCard could be had for nothing: "Add to plan" only stored what the browser said.
- The server said "got it" to the payment service even when it couldn't use the news, so a payment could get lost. Now it says so and the news comes again.
- News from the payment service that comes twice, late or in the wrong order changes nothing any more, and when two changes fall into one second BuildFlow asks how things stand instead of guessing.
- A paid plan hung on the buyer's email and got lost when the Owner changed. Now it belongs to the workspace.

## What you have to set up

Do this first in the payment service's test mode, then once more for real money. BuildFlow never sees a card. Type the keys in yourself, into the host's settings (or `server/.env` for a try on this Mac); never give them to a chat.

1. Make an account at [stripe.com](https://stripe.com) and fill in what it asks about the business and the bank account.
2. **Product catalog → Add product**, three times. Every price is *Recurring* and *per unit* (one unit is one person), in US dollars:

   | Product | Monthly price | Yearly price |
   |---|---|---|
   | Pro | $20 | $192 |
   | Business | $25 | $240 |
   | TimeCard | $8 | $76.80 |

3. Copy the ID of each price (`price_…`) into its setting: `STRIPE_PRICE_PRO_MONTHLY`, `STRIPE_PRICE_PRO_YEARLY`, `STRIPE_PRICE_BUSINESS_MONTHLY`, `STRIPE_PRICE_BUSINESS_YEARLY`, `STRIPE_PRICE_TIMECARD_MONTHLY`, `STRIPE_PRICE_TIMECARD_YEARLY`.
4. **Workbench (at the bottom, or under Developers) → Webhooks → Create an event destination:** your account; payload format **Snapshot** (the page recommends *Thin*; BuildFlow can't read that one); these five events; and the address `<your address>/api/billing/webhook`.
   - `checkout.session.completed`
   - `checkout.session.async_payment_succeeded`
   - `customer.subscription.created`
   - `customer.subscription.updated`
   - `customer.subscription.deleted`

   Then *Reveal secret*, and put it into `STRIPE_WEBHOOK_SECRET`.
5. **Billing → Revenue recovery → Retries:** keep the automatic retries, and choose **cancel the subscription** for when all of them fail. BuildFlow then puts the workspace on Free and says why.
6. **Developers → API keys:** put the secret key into `STRIPE_SECRET_KEY`. Do this last: it is the switch. The 14 days of every workspace start when the server starts with everything set.
7. Look at the server's first lines. They say "Billing: … ready", or exactly what is still missing.
8. In test mode, buy Pro with the service's test card, change it, end it. Then swap key, secret and prices for the live ones. That gives every workspace 14 fresh days again.

**An Enterprise customer:** make the subscription by hand in the payment account and write two things into its *metadata*: `orgId` (the workspace's ID) and `planId` = `enterprise`.

Where the steps come from: [webhooks](https://docs.stripe.com/webhooks), [retries](https://docs.stripe.com/billing/revenue-recovery/smart-retries).

## What I chose without asking

- The free days count from the day a workspace is finished being set up, so a slow start costs nobody a day.
- Payments off and on again, or from test to live, gives everybody 14 fresh days. Better too many than a locked customer.
- A plan bought during the free days costs nothing before they are over.
- A payment that fails stops nothing at first. When the payment service gives up, the workspace goes on with Free and the page says why.
- A plan that ends goes on until the end of what is paid, then Free. It can be kept until then.
- A failed payment has to be put right, and an ending plan kept, before the plan can be changed.
- TimeCard is bought beside Free or Pro and has its own bill. Business holds it; changing to Business ends the separate one. Changing the number of people on Pro and on TimeCard is two visits to the payment page.
- Without TimeCard the logged hours stay readable; logging and approving need it. The offer has a button "Read what was logged".
- The number of people paid for is the limit on Pro and Business, and never fewer than are in.
- The demo, and workspaces made from it, never end.
- The cards show only what is really different. The drawing said "More than one workspace" and "Unlimited jobs", but every plan has both.

## Decide some time

- **The price of Business: decided on 31 December 2026.** It was $48, though it holds nothing but Pro and TimeCard, which cost $28 bought apart. The user chose $25, or $20 paid by the year.
- **Tax** isn't added to the prices. The payment service can do it; ask whoever does the books.

## How it was tried

In a private copy on this Mac, by clicking through a real browser, with a clock that can be moved on and a pretend payment service:

- A workspace 200 days old with payments off (nothing locks), payments switched on (14 fresh days), day 14 (open), day 15 (window, line, changes refused).
- On day 15: a refused card, going back without paying, the browser's own Back, Pro for 6 people, then for 9, a refused change to yearly, a failed payment, paid after all, the same news twice and late, given up and back to Free. Then Business by the year with a slow bank, ending it, keeping it, ending it for good, TimeCard added and ended. Afterwards everything that had been made was still there.
- Light and dark at 1440, 768 and 390 px, by keyboard, as Owner and as Member, in an empty workspace, and with `?look=off`.

### The tests

- **Shared:** 165 passed.
- **Server:** 715 passed, 4 failed, 2 skipped. The four are in `server/test/weather-conflicts.test.ts` and failed before this work too (New Year's Day; the chat `week` puts them right). Afterwards only an unused word and line breaks changed in the server's files; the plan, permission and payment-news tests ran again after that, and all 97 passed.
- **Page, new look:** 1326 passed, 1 failed, 8 skipped. The one was mine: the plan window was missing from a list of colours in the look before. That is six lines in `client/src/app-shell-client-desk.css`. All 28 test files that read style sheets ran again after that and passed; the whole page suite didn't.
- **Types, lint, styles, formatting:** all passed, after the last change.

## Not done, not checked

- Never tried against the real payment service: there is no account yet.
- "Take my data along" and "Delete the workspace" are for the chat `your-data`. Their place is ready in `client/src/plans/Leaving.tsx`; until then nothing is shown. Deleting has to end what the workspace still pays for: `plans.purchases(orgId)` lists it. Their routes should ask for `export.data` and `org.danger`, which go on without a plan.
- The Mac app doesn't know the new answer yet. It shows the server's sentence as an ordinary error.
- No emails yet: nobody gets a mail before the free days end or when a payment fails. The payment service can send its own; its settings have a switch for it.
- With `?look=off` everything works, but it is plain; it was drawn for the new look.

## Seen on the way, not mine

- **The front page can ask the server for the whole workspace hundreds of times.** It happens in the developer version (the one on 5173) when the page opens on the landing address: about 700 requests in 2.5 seconds, and with a record link (`#open/…`) it stayed on the grey placeholders. The version before this work does the same. Cause: `loadWorkspace` in `client/src/App.tsx` throws away an answer when a newer request is under way, and the effect behind `atHiddenLanding` then starts the next one. React's StrictMode starts two at once, so they chase each other. The built version doesn't start two; that is read from the code, not tried.
- **The line of the shared demo (`.bf-demo-bar`) is covered in the new look.** The page lies over it. It can float at the foot like the plan line does (`client/src/look/plans.css`).

## Where the public pages say something else (for `honest-site`)

Line numbers are `client/src/App.tsx` on this branch.

| Where | It says | True is |
|---|---|---|
| 1257-1288, 1561, 1572, 13640, 13706, 13786, 14979, 17633 | Free is a "14 day trial" or "14 day demo" | 14 days of everything, then Free for up to 5 people, for as long as they like |
| 1257, 1264, 1274, 1561 | Free has "limited jobs" | No limit on jobs in any plan |
| 8860, 9194, 9515, 9820, 10125, 10442 | "a trial of Pro is on when you sign up" | 14 days of everything |
| 1365, 1517, 6401, 9204 | An add-on at $12 (Map & Field Ops) | It isn't sold; TimeCard at $8 is the only add-on |
| 1521 | "Pro at $20 plus the three modules at $29 comes to $49" | Pro $20 and TimeCard $8 is $28 |
| Comparison table (from 13625) | Capacity planning, readiness rules and weekly reports aren't in Free; dispatch and field permissions only in Business | Every plan has them |
| 1539 and several places | "Unlimited seats" | As many as are paid for |
| Enterprise | SSO and a security review | Not in the program |
| `onboarding/PlanStep.tsx:94`, `onboarding/recommendPlan.ts:92` and `:100` | "Starts a 14-day trial", "on a 14-day trial" | 14 days of everything, whatever is picked |

The prices themselves ($0, $20 or $16, $25 or $20, TimeCard $8) are the same everywhere. `FREE_PLAN_SEATS` in App.tsx and in `recommendPlan.ts` can become `PLANS.free.people`.

## For the Updates page

```ts
{
  id: "plans-and-free-days",
  date: "2026-12-31",
  title: "14 free days, then the plan you pick",
  summary: "Every workspace has 14 days with everything open. After that you pick a plan in Settings, and Free is one of them.",
  points: [
    "Billing in Settings shows where you stand, what each plan costs for your people, and the way to your bills.",
    "Without a plan you can still read and download everything. Nothing is deleted or hidden.",
    "Free is for up to 5 people. Nobody has to leave when there are more."
  ],
  icon: "launch",
  link: { page: "settings", view: "billing", label: "Open Billing" }
}
```
