# BuildFlow on Replit

One Replit app runs all of BuildFlow's customer-facing side on one address:

- the landing page and the marketing site,
- signing in and registering,
- the program itself (Dashboard, Schedule, Projects, Crews and the rest),
- and the API behind them, under `/api`.

It is one process. `npm run build` writes the pages to `client/dist`. `npm start`, with
`NODE_ENV=production`, runs the API server, which serves those pages as well
(`server/src/serveClient.ts`). On Replit it listens on port 5000, mapped to the public port 80
(`.replit`); anywhere else it defaults to 4300.

Those are the only apps in the repository: the Dev Admin Panel and the Sales & Support Desk
consoles left it on 2026-09-23 (README, "Removed from the repo").

## Getting it onto Replit

1. On Replit, **Create App → Import from GitHub** and choose `LiamBorn/BuildFlow`. The repository is
   private, so Replit asks for access to it.
2. **Switch to the branch `redesign/dashboard-21st`** in Replit's Git pane. New work lands on that
   branch; `main` was brought up to it on 2026-09-23 and only moves when someone moves it.
   Alternatively, make `redesign/dashboard-21st` the default branch on GitHub before importing.
3. Press **Run**. The first run installs, builds and starts, which takes a few minutes. The preview
   shows the landing page.
4. To give it a public address, use **Publish → Reserved VM**. The build and run commands come
   from `.replit`.

**If Replit's Agent offers to change the setup, decline.**
- **Its own sign-in (Replit Auth, which is Clerk).** BuildFlow has its own sign-in and register.
- **A new run setup or more ports.** A published Replit app may expose exactly one port, the one on
  80. An extra port, or a server on a port that is not mapped to 80, fails the publish.

On 2026-09-24 the Agent had done all of these in the imported copy, and that copy was reset to
GitHub.

## Secrets (Tools → Secrets)

None is needed for a first look. Without them, BuildFlow for Mac's voice gives demo answers, emails are written to
the log instead of sent, billing is off, and Google and Microsoft sign-in say they are not switched
on.

| Secret | What it turns on |
| --- | --- |
| `BUILDFLOW_PUBLIC_URL`, `BUILDFLOW_CLIENT_URL` | The app's own address (for example `https://buildflow.<you>.replit.app/`), used in email links, sign-in return addresses and the weekly digest. **Set these first — it is a security setting, not a cosmetic one.** Until `BUILDFLOW_CLIENT_URL` is set, the origin in an emailed verification, invite or password-reset link is taken from the caller's own `Origin` header, which any client can set to any address; a stranger can then make BuildFlow email one of your users a genuine reset link that points at their site. Once set, the configured address wins and the header is only accepted if it matches. The server warns about this at startup. |
| `ANTHROPIC_API_KEY` | Not needed on Replit: turn on **AI Integrations for Anthropic** (Replit managed) and the app receives `AI_INTEGRATIONS_ANTHROPIC_API_KEY` and `AI_INTEGRATIONS_ANTHROPIC_BASE_URL`, with the calls billed to the Replit account's credits; the startup log then says `LIVE … through Replit AI Integrations`. Set `ANTHROPIC_API_KEY` only to use an Anthropic account of your own instead — it wins when both are present. Either way, BuildFlow for Mac's voice answers for real — and every answer is a paid call, so this is the one secret that turns a request into money. It is capped for that reason: 40 questions an hour, counted per customer account, or per address for visitors on the shared demo (they share one account, so counting them per account would let the first spend everyone's). With NEITHER configured — no `ANTHROPIC_API_KEY`, no `ANTHROPIC_AUTH_TOKEN`, and AI Integrations off — the voice answers from the person's own inbox and nothing is billed. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_SECURE`, `SMTP_FROM` | Emails really go out: verification, invites, resets, digests. |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_PRICE_*` | Paid plans. Nothing is sold and nothing ends until all of them are set; then every workspace gets 14 free days. |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `MICROSOFT_CLIENT_ID`, `MICROSOFT_CLIENT_SECRET` | Sign-in and Meetings calendars with Google and Microsoft. Register these redirect URIs with the provider, using the app's address in place of `<address>`: `<address>/api/auth/oauth/google/callback`, `<address>/api/auth/oauth/microsoft/callback`, `<address>/api/calendar/google/callback` and `<address>/api/calendar/microsoft/callback`. |
| `BUILDFLOW_SECRET` | Signs the cookie that carries a sign-in or Connect round trip. Unset, the key is invented per process, so a restart between the click and the provider's redirect refuses the sign-in — and if the deployment ever runs more than one instance (Autoscale), every attempt is refused, because one instance signs and another verifies. Any long random string, kept the same across restarts. For sign-in with a provider it only matters once one above is set, and the server says so at startup. It also locks the keys of two-step sign-in and of connected calendars in the database: set it before anybody uses either, and never change it, because codes from a phone stop working then (spare codes still do) and every calendar has to be connected again. |
| `WAITLIST_ADMIN_TOKEN` | Guards `POST /api/waitlist/announce`, the launch broadcast. One accepted call emails every waitlist subscriber not yet written to, from your own domain, so this is the most consequential single request in the API and this token is all that guards it — make it long and random. Leave it unset until the day you want to send it: the route then answers 503 and cannot be called at all. Five attempts an hour per address. |
| `OPS_ADMIN_TOKEN` | Opens the ops endpoints under `/api/ops` (take and list backups, platform counts, runtime stats). Send it as the `x-ops-token` header rather than the `?token=` form these routes also accept: a query string is recorded in full by Replit's edge log, by any proxy in front of it and in browser history, and a secret in a log is a secret you have to rotate. In production, leaving it unset keeps the routes closed rather than open. Ten wrong tokens from one address locks that address out of all four for fifteen minutes; a correct token is never counted and a success clears earlier failures, so polling with the right token is never affected. |
| `BUILDFLOW_DATA_FILE` | Where the databases and their backups live. Unset means `server/data`, which a published app does not keep — see below. |

`server/.env.example` describes every setting. Never put real values in the repository; Replit's
Secrets are where they belong.

## Know this before real customers use it

- **SQLite is the working copy; PostgreSQL is the durable copy** when `DATABASE_URL` is present.
  The main account/demo image and each workspace image are stored as byte-for-byte `bytea`
  images, not relational BuildFlow tables. Startup hydrates the local working files before
  opening stores. The first PostgreSQL-backed start imports existing local workspace images;
  later starts use PostgreSQL images rather than stale local workspace files. Workspace saves
  and deletions are queued, retried, flushed on shutdown, and fenced against older servers.
  The schema is in `server/sql/file-images.sql` and must exist in **development** before running.
  A missing/unreachable PostgreSQL database stops startup rather than opening disk-only data.
  Without `DATABASE_URL` (or during tests), BuildFlow remains file-only — except the published
  app: `.replit`'s publish command sets `BUILDFLOW_REQUIRE_DATABASE=1`, so a deployment without
  `DATABASE_URL` stops at startup with a message naming the fix, instead of serving from files that
  the next publish erases. Backups stay local
  under the configured data directory and are not copied to PostgreSQL; they are not durable
  restore points for a published app.
- **Reserved VM, and only one of it.** Step 4 above says Reserved VM rather than Autoscale, and this
  is why: the durable copy is owned by one process at a time. A starting process claims it by bumping
  `epoch` in `buildflow_file_epoch`, and every save checks it still holds the current epoch. That is
  exactly what makes a redeploy safe — the old process is fenced out, shuts itself down through the
  handoff, and the new one takes over — and it is the same mechanism that makes a second *concurrent*
  instance unworkable: two would fence each other in turn, each shutting down as it loses, so
  Autoscale would leave them restarting one another instead of serving. The failure is loud, which is
  the good news; nothing is silently written to a copy that is no longer owned.
  Three smaller things assume one process too, and would each need solving before more than one:
  - `BUILDFLOW_SECRET` (above). Unset, a sign-in or Connect cookie only verifies on the instance that
    issued it, so the flow fails whenever the provider's redirect lands on another one.
  - Monday's weekly digest skips an org whose store already records this week's send
    (`digest:lastSentWeek`), and that record is written *after* the mail goes out. Two instances
    ticking together could both send before either marks it — a duplicate email to a customer.
  - Rate limits are per-process unless `REDIS_URL` is set (`server/src/rateLimit.ts` falls back to an
    in-process limiter on purpose), so N instances allow N times the intended ceiling.
- **`TRUST_PROXY=1` is in the run command for a reason — do not drop it when editing `.replit`.**
  Replit terminates TLS and forwards, so without it every request looks like it came from the proxy:
  all visitors share one rate-limit bucket (one caller can spend the public ceilings for everybody and
  lock everybody out of `/api/ops`), and `req.secure` is false so HSTS is never sent. Unset is still
  the *safe* default rather than a hole — `req.ip` falls back to the socket address, which a client
  cannot choose, so nobody can pick their own bucket — but it is the wrong default behind a proxy. The
  server says so once, on the first request that arrives with an `X-Forwarded-*` header while the
  variable is unset, rather than on every request.
- **What the `[data]` lines in the deployment log mean.** The durable copy is guarded by a
  PostgreSQL advisory lock as well as the epoch, and the lock's connection is the part most likely to
  be dropped by a managed database that suspends idle sessions — so these appear in normal operation:
  - `PostgreSQL lock connection lost; reconnecting` — the lock's connection dropped. Expected.
  - `PostgreSQL lock reconnect failed; retrying` — the first three failed attempts while the
    database is unreachable, then `PostgreSQL lock reconnect still failing: N attempts in Ns,
    retrying every second` once a minute. It keeps retrying every second with no cap for as long as
    the outage lasts; only the printing is thinned, so a long outage stays visible without burying
    every other line of the log.
  - `PostgreSQL lock reacquired` (with `after N failed attempt(s)` when there were any) — back to
    normal.
  - `old process fenced out: a newer BuildFlow process owns the saved files` — a newer process took
    over and this one is shutting itself down. Normal on a republish.
  - `The PostgreSQL handoff lock was not released within 30s; taking over by raising the epoch` — a
    starting process waited for the lock and nobody gave it back, so it took over anyway (below).
    Not normal, but not an outage: the app starts and serves.
  **Losing the lock does not stop SAVES, and does not risk a mixed image.** Every save opens a
  transaction and re-reads the epoch `FOR UPDATE`, refusing if it is no longer the owner, so a process
  that has lost the *lock* still saves correctly while its *epoch* is current.
  **STARTING UP was the exception, and it is the one that bit.** Until 2026-09-24 `FileDurability.start`
  waited up to 30 seconds for the lock and then threw `Timed out waiting for the previous BuildFlow
  process to flush its saved files`, which Replit turned into a crash loop. A lock still held by a
  session PostgreSQL had not yet reaped kept the published app from starting at all (for about 36
  minutes that day), even though every save would have been safe. Now the lock is a courtesy at
  startup too. What it buys is a clean handoff: a starting process waits up to 30 seconds for it and
  signals `buildflow_handoff` so the outgoing one can flush first. If nobody gives it back (an owner
  that stopped answering, or a session whose client died without the database noticing), the starting
  process **takes over anyway by raising the epoch**. That fences any previous owner, which is exactly
  the guarantee above. It then logs the line listed above and keeps trying for the lock in the
  background. The worst case is losing the queued writes of an owner that could not flush (at most the
  400ms save debounce), never a half-written image.
- **The published page carries two `Strict-Transport-Security` headers** on `*.replit.app`: Replit's
  edge sends one and BuildFlow sends its own. Browsers process only the first, so this is harmless,
  and BuildFlow's is kept deliberately — it is the app's own guarantee, and on a custom domain or any
  host whose proxy does not add HSTS it is the only one. Nothing to fix; it just looks odd in a
  response-header list.
- **The production database had to be switched on.** Replit's docs say the production database is
  created during publishing when needed; for this app it was not, and the published app ran on
  files, losing its accounts at every publish, until **Create production database** was turned on
  in the Republish dialog (2026-09-24). The deployment log then said `[data] Imported … into
  PostgreSQL` once and `[data] Loaded … from PostgreSQL` on every start since. `BUILDFLOW_REQUIRE_DATABASE`
  (above) now makes a missing production database stop the start rather than go unnoticed.
- **Before a future Publish:** development and production are separate databases. Publish the
  two-table schema through Replit's schema promotion. Leave **Set up your production database with
  your current development data** off on every publish from now on: it copies development records
  over production, which would erase the live site's accounts and workspaces. (It was used once, to
  create the production database, when the live site held only test data.) If a previous production
  VM has files that are *only on its disk*, export them separately **before** replacing that VM and
  reconcile them with the production PostgreSQL images.
- **Restore:** stop the API, run `npm --workspace server run restore` to list local snapshots,
  then `npm --workspace server run restore -- --latest` (or specify a workspace base or snapshot
  filename). The CLI verifies the selected SQLite image, preserves the replaced image as a new
  local snapshot, and commits only the restored workspace image to PostgreSQL before success.
  Do not swap SQLite files while the API is running: its in-memory stores would overwrite them.
- **`BUILDFLOW_DATA_FILE` sets the local data location.** It moves the main database, per-workspace
  databases, and local backups together. This setting does not make the files durable by itself;
  PostgreSQL makes the workspace files durable when a database is attached.
- **A visitor who opens the program without signing in lands in the shared demo workspace.** Every
  such visitor sees the same one, as the same account (`demo@buildflow.com`, role owner), so on a
  published address the demo is not one person poking at seed data — it is everyone at once. It is
  therefore **read-only on a published app**: writes are refused with `403 demo-read-only` and a
  message pointing at signing up, and the shell shows a bar saying so before anything is clicked.
  Reads are untouched, and `POST /api/feedback` still works, because that says something about
  BuildFlow rather than changing the workspace.
  The lock follows the deployment, not the code: on when `NODE_ENV=production`, off on a developer's
  machine — where the demo is the sandbox the suite and the dev server work in. `DEMO_READ_ONLY=on`
  or `off` forces it either way, which is how to demonstrate the locked behaviour locally, or to
  unlock a published copy temporarily.
