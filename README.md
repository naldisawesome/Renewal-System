# Renewal System — Cactus &amp; Blanket

A web app that replaces the manual renewal spreadsheet workflow: upload the raw export, the
system sorts and stores every row, a manager allocates renewals to advisers, and advisers work
their list and leave notes — all with logins and role-based access.

Built with the same stack as your other projects: **Next.js 14, Prisma, PostgreSQL (Supabase),
NextAuth, Zod, Tailwind**, deployed on **Vercel**.

---

## What it does

- **Upload** the `.xlsx`/`.csv` renewal export exactly as it comes out of your source system
  (`Client Name`, `Policy Number`, `Insurer`, `Sales Team`, `Renewal Date`, `Invoice Total`, etc.)
  and pick which book it belongs to: **Cactus Renewals (CIL-CC)**, **Cactus Contract Works
  (CIL-CW)**, **Blanket Renewals (BAL)**, or **Blanket Contract Works (BAL-CW)**.
- Uploading a file again **only adds rows that aren't in the system yet**. Rows already in the system
  are never changed or removed, so assignments, statuses, notes and details stay exactly as they are.
- **Login / logout** with five roles (people sign in with their company Google account):
  - **Super Admin (manager)** — uploads files, approves new accounts, allocates renewals,
    sees everything across both books.
  - **Adviser** — sees only the renewals assigned to them, updates status, adds notes. They can also open,
    **view only**, any other policy of a client they already look after (Cactus or Blanket) and ask for it to be
    moved to them with **Request transfer**.
  - **Underwriter** — works the renewals assigned to them as underwriter and records the quote.
  - **Policy Service Associate** — read-only view of All renewals, can leave notes.
  - **Manager** — sees **My team** only: the Domestic and/or Commercial team they manage, view only (see Teams below).
  Name and email come from the person's Google account and can't be edited in the app.
- **Self-registration with approval** — an adviser creates an account, but can't log in until a
  manager approves them from the Users page.
- **Allocation** — the file's original "Sales Team" column is kept and shown for reference only;
  a manager manually assigns every renewal to an adviser from a checklist-style table (bulk
  select + assign, or reassign later).
- **Transfer requests** — when a client's policies are split between advisers, an adviser opens the other policy
  from "Other policies for this client" (view only: they can read it but not change status, details, follow-ups or
  notes) and clicks **Request transfer**, with an optional reason. Super Admins are notified, see a reminder on
  Renewals, and decide on **Settings → Transfer requests** or on the renewal page itself. **Approve** moves the
  policy to the adviser who asked (status, notes and the underwriter stay as they are; a Not assigned policy becomes
  Needs quote) and tells both advisers; **Decline** leaves it where it is and tells the adviser, with the admin's note.
  Everything is recorded in the renewal's history and the Audit log. Can be switched off under Feature switches.
- **Comments** — a running notes thread on every renewal, visible to the assigned adviser and all
  managers.
- **Database-backed** — everything is stored in Postgres via Prisma, so nothing lives only in a
  spreadsheet again.
- **Full user management** — Super Admins can add, edit, and delete advisers/managers directly
  (not just approve self-registrations). Accounts created this way are active immediately with a
  temporary password, and the new user is forced to set their own password the first time they
  log in.
- **Sort and browse by Month/Year** — All Renewals can be filtered to a specific renewal month
  (e.g. "Jul 2026") and sorted earliest/latest first. The Overview page shows a "By Renewal Month"
  breakdown, and every renewals table shows a Month/Year column.
- **Notes right from the list** — advisers get a **Notes** button on every renewal in "My
  Renewals" that opens a quick popup to read and add notes without leaving the list (it also shows
  the current note count on the button). Managers get the same **Notes** button on the All
  Renewals and Allocate tables, so they can leave notes without opening the full renewal page.
- **Notification bell** — whenever someone leaves a note on a renewal, the assigned adviser and
  anyone else already in that note thread get a notification (a small red badge on the bell icon
  in the top nav). It refreshes in the background every so often (there is no always-open live
  connection any more). Clicking a notification jumps straight to that
  renewal and marks it read.
- **Back button** on the renewal detail page, so you can return to wherever you came from (All
  Renewals, Allocate, or My Renewals) without losing your filters.
- **"Portfolio" and "Type"** — renamed from "Company" and "Book" throughout the interface for
  clarity. The underlying data is unchanged, this is just clearer wording.
- **Full CRUD on renewals** — Super Admins can now **add** a renewal manually (for policies that
  weren't in the uploaded file), **edit** every field on the renewal detail page, and **delete** a
  renewal entirely, in addition to the existing read/allocate/status flows.
- **Audit trail / history log** — every renewal now has a **History** section showing who did
  what and when: created, status changes, assignment/reassignment, and edited fields are all
  logged with the acting user's name and a timestamp. Bulk file uploads are tracked separately at
  the batch level (visible via the upload result) rather than logged per-row, to keep uploads fast.
- **Loading states everywhere** — switching between admin tabs (Overview, All Renewals, Allocate,
  Upload, Users), changing a filter/dropdown, and opening a policy all show a loading spinner
  while the new data loads, instead of a blank pause. Every action button (adding a user, saving
  an edit, deleting, uploading, posting a note, changing status) shows a spinner while it's
  working, too.
- **Duplicate-upload warning** — if a file you upload adds new policies that share a policy
  number with an existing renewal under a *different* Portfolio or Type, you get a clear warning
  right after upload. This is almost always caused by re-uploading the same file with the wrong
  Portfolio/Type selected - the warning catches it immediately instead of weeks later.
- **Bulk delete** — Super Admins can select multiple renewals (checkboxes, same pattern as
  Allocate) on both the All Renewals and Allocate pages and delete them all at once - useful for
  cleaning up accidental duplicate uploads.
- **@mention in notes** — type `@` in any note field (the quick Notes popup or the full renewal
  page) to pull up a list of active users; picking one tags them and sends them a notification
  specifically saying they were mentioned, separate from the regular "someone left a note"
  notification.
- **Sales forecast dashboards** — a new **Dashboard** tab for both roles. Managers see forecasted
  sales (tallied from invoice totals) across everyone, filterable by Month, a custom date range,
  and by Adviser, plus a monthly trend chart and breakdowns by status and by adviser. Advisers get
  the same dashboard scoped to only their own assigned renewals, with Month/date filters (no
  adviser filter, since it's already just theirs).
- **New role: Policy Service Associate** — a third role alongside Super Admin and Adviser. They
  see only an **All Renewals** tab covering every policy across the whole system (not scoped to
  them), can open any policy and leave notes (including @mentions), but can't change a status,
  edit a policy's details, allocate, upload, delete, or manage users. These accounts can only be
  created by a Super Admin from the Users page (there's no public self-registration path for this
  role, the same way there isn't for Super Admin).
- **New role: Underwriter** — has the same access as an Adviser (My Renewals, Dashboard, can
  change status and leave notes on renewals assigned to them), but scoped to a separate
  **Underwriter** assignment rather than the Adviser one. A renewal can have an Adviser and an
  Underwriter assigned independently at the same time. On **Allocate**, a toggle lets a manager
  switch between "As Adviser" and "As Underwriter" before picking who to assign - both All
  Renewals and Allocate now show an **Underwriter** column right next to **Adviser**, and All
  Renewals can also filter by Underwriter.

## Status steps (current)

Not assigned → **Needs quote** → Quoted → Contacted → Renewed, Cancelled or Lapsed. Moves go forward one step at a
time; each step is set by the role that owns it; Super Admins can correct any renewal to any status. "Needs quote"
is the old "Assigned" and "In Progress" merged into one step: older renewals stored as In Progress are still valid
and are shown and treated exactly as Needs quote (no data was migrated).

## How the app is laid out (November 2026 redesign)

- **Top bar.** Renewals, Board, Upload, Insights, and a Settings menu: Users, Announcements, Audit log, System
  health and (owner only) Feature switches. Find a renewal (Ctrl+K) is on the right. Advisers and underwriters see My renewals, Board and
  (advisers) My dashboard.
- **Renewals list (home).** Due-date stops across the top filter the list. One Filters button holds Status, Deadline,
  Renewal month, Portfolio, Type, Adviser, Underwriter and Sales team. The list opens with the filters you used
  last. Select rows for the actions bar: Assign (one person, remove, or share evenly), hand-over note, Set
  follow-up, Delete. "Move someone's renewals" moves a whole list between people.
- **Renewal page.** Key facts under the client name; Activity (notes and changes) as the main column; status, follow-up,
  policy details and the client's other policies on the right. No tabs. Follow-up and the client's other policies are on the right.
- **Upload.** Uploads only add what is missing; nothing already in the system is changed or removed (details,
  status, allocation, notes). Choose "New renewals and contract works" or "New contract works only". Every upload
  is previewed before saving and the latest one can be undone. The heading row can be anywhere in the first 15
  rows of the file.
- **Insights.** Forecast, Time at each step, Outcomes.
- **Stuck tag, quick notes, Today line, bulk follow-up** work as before. Underwriters also see how many renewals
  are waiting for their quote.
- **AI agent (Settings).** Room for the company AI agent: the system sends it events (renewals added, assigned,
  status changes, notes, follow-ups) and the agent can look renewals up read-only. Off until set up in Vercel with
  `AI_AGENT_WEBHOOK_URL`, `AI_AGENT_SECRET` (optional), `AI_AGENT_EVENTS` (optional) and `AI_AGENT_API_KEY`. The
  page has the setup details for IT and a test button. Code: `src/lib/agent.ts`, `src/app/api/agent/`.
- **Client bookings.** Each adviser sets up their own booking page under **Bookings** (top bar): the link name
  (`/book/<name>`), meeting name, how they'll meet, a note for clients, length (15–60 minutes), gap between meetings,
  minimum notice, how far ahead, time zone, and their hours for each weekday. Clients open the link with no sign-in,
  pick a day and time (7 days at a time), give their name, email and optional phone and notes, and get a confirmation
  with an "Add to my calendar" file. On every open policy they hold, the adviser has a **Client booking** card with
  **Send renewal invitation**: it fills in the invitation (client name, policy number, insurer, renewal date, this
  policy's booking link, adviser name) and opens it in the adviser's own Gmail (or another email app, or copy), so it
  comes from their real address. Each policy link is signed, so a booking made from it is tied to that policy: it
  shows on the policy, is recorded in its history, and notifies the adviser. The Bookings page lists upcoming
  appointments (Add to calendar, Cancel) and asks "How did it go?" afterwards (Done / No-show). Times can't be
  double-booked, bookings need the minimum notice, and the public page is rate-limited with a hidden bot trap. Clients
  aren't emailed automatically (no email service yet); cancelling tells the adviser to let the client know. The
  invitation wording is a placeholder until the team's template is added (`DEFAULT_INVITE_SUBJECT` /
  `DEFAULT_INVITE_BODY` in `src/lib/booking.ts`). Feature switch: "Client bookings". Code: `src/lib/booking.ts`,
  `src/lib/bookingTokens.ts`, `src/lib/bookingServer.ts`, `src/app/book/`, `src/app/workspace/bookings/`,
  `src/app/api/book/`, `src/app/api/appointments/`, `src/app/renewals/[id]/BookingCard.tsx`.
- **Teams and managers (Domestic / Commercial).** On **Settings → Users → Edit**, a Super Admin ticks the team(s)
  an adviser is in (Domestic, Commercial or both) and, for someone with the **Manager** role, the team(s) they manage.
  The Users list shows a **Team** column ("Manages Domestic" for managers). A Manager signs in to **My team**
  (`/team`): the team's forecasted sales, policies, secured/renewed and overdue at the top, each adviser side by side
  below (same month and date filters as Insights), and one adviser's charts and policies when a name is selected.
  Managers who look after both teams get a Domestic / Commercial switch. They can open their team's policies
  **view only** (no status, details, follow-up or note changes) and Find a renewal searches only their team's
  policies. Super Admins also get an Everyone / Domestic team / Commercial team filter on **Insights → By adviser**.
  Team changes are recorded in the Audit log. Code: `src/lib/teams.ts`, `src/lib/teamAccess.ts`, `src/app/team/`,
  `src/components/insights/AdviserViews.tsx`, `src/components/insights/TeamSwitch.tsx`.
- **Role changes apply straight away.** When a Super Admin changes someone's role, that person doesn't need to sign
  out: within about a minute their open page takes them to the home page for the new role, with the right menu.
  Suspending or deleting someone signs them out within about a minute in the same way. (Open pages re-check the
  session every 45 seconds; code: `src/components/RoleWatcher.tsx`, the jwt callback in `src/lib/auth.ts`.)
- **Brand colours.** Blanket navy `#083D77` (main colour), Cactus midnight `#13143E` (sign-in panel) and Cactus
  orange `#C8693A` (Cactus marks). Change them in `tailwind.config.ts` (`brand`, `ink`, `cactus`) and the CSS
  variables at the top of `src/app/globals.css`.
- **Party mode (special occasions).** The owner switches **Party mode** on in Feature switches (with an optional
  occasion message). Everyone then gets a party button in the top bar to turn on, just for themselves, confetti
  and the Blanket Cover mock-up's party scene (kiwis, disco ball, flying Blanket carpet with a dancing cactus;
  no bosses). Switch it off again after the occasion. Code: `src/components/PartyMode.tsx`.
- **Who's online (Users page, Super Admins).** An Online column and a dot on each avatar: **Online** (green) =
  the system is open and they've clicked, typed or scrolled in the last 15 minutes; **Idle** (amber, "Idle for 27
  min") = open but untouched for 15+ minutes; **Offline** = closed or the computer is asleep (no heartbeat for 3
  minutes), with "Last seen 2 h ago". Each open tab sends a small heartbeat once a minute (`/api/presence`), and the
  Users page refreshes itself every minute. Code: `src/lib/presence.ts`, `src/components/PresenceBeat.tsx`.
- **Report a bug or request a change.** The bug icon in the top bar (everyone) opens a short form: something's
  wrong or I'd like a change, a title, what happened, optional expected result and steps, and how urgent it is. It's
  filed straight into the project management system (Not-Jira-System) as a task in the **RNL** project: bugs as Bug
  type with severity (Low → minor, Medium → major, High → blocker), requests as Feature, priority from the urgency.
  The task includes who sent it (name, email, role), the page they were on, the time (NZ) and their browser, and the
  person sees the task number (e.g. RNL-142). Set up in Vercel with `PM_URL` (the project management system's
  address), `PM_API_TOKEN` (an API token made under Account settings there; tasks are created as that token's
  owner) and optionally `PM_PROJECT_KEY` (defaults to `RNL`). If it can't be sent, the report is kept under
  Settings → System health → Problems so nothing is lost. System health shows whether the connection works. Limited
  to 10 reports per person per hour. Feature switch: "Report a bug or request a change". Code:
  `src/lib/projectManagement.ts`, `src/app/api/feedback/route.ts`, `src/components/FeedbackButton.tsx`.
- **Feature switches (owner only).** Every switchable feature with an on/off switch and an optional message. Off
  means hidden for everyone except the owner; pages show a "switched off for now" page and the matching APIs
  answer 503. Changes reach everyone within about 5 seconds. Every change is in the Audit log.
- **Removed in the redesign:** Calendar, the widget picker, Saved views, the What's new notice, and the separate
  Allocate, Admin tools and Overview pages. Their old addresses redirect. See `CHANGES.md`.
- **Design system.** Colours and type are defined once in `tailwind.config.ts` and `src/app/globals.css`
  (`slate` = neutral, `brand` = jade accent, `ink` = the actions bar and sign-in panel). Shared building blocks: `Runway` (due-date stops),
  `CommandSearch`, `InsightsTabs`.

## Owner and feature switches

The owner is the one person who can open Feature switches. It is claimed **once, automatically**, the first time
an active Super Admin signs in while nobody is owner yet:
- if the Vercel setting `OWNER_EMAIL` is set, the account with that email;
- otherwise the Super Admin named exactly "Reynald Arro", and only if exactly one active Super Admin has that name.

The claim is a single database statement, so two sign-ins at the same moment cannot both win. After that it
stays with the account and nothing in the app can change it. **Set `OWNER_EMAIL`** (Vercel → Settings → Environment
Variables → value is your sign-in email address, then redeploy) so it does not depend on a name.

To add a new switchable feature: add it to `src/lib/features.ts`, guard its page with
`await requireFeature("key")` and its API with `const off = await featureOff("key"); if (off) return off;`, and
hide its buttons with `<Feature name="key">`. The route-access test fails if an API route stops checking who is
calling.

## Tests and quality checks

- `npm test` (also run by every Vercel build) runs the unit tests in `src/lib/__tests__`, including a test that
  runs every API route handler and checks that nobody signed in is refused and that an Adviser is refused on
  every Super-Admin-only handler.
- The QA audit documents (defect register, results, traceability, regression plan, release readiness,
  remediation plan) are kept in `qa-reports/` in the project folder of the working copy; they are not part of the
  deployed app.
- Whenever a fix or feature is made, this README, `CHANGES.md` and the QA documents are updated in the same
  change.

---

## Setup — no installs, no VS Code, everything through the browser

This path never touches npm, Node, or a terminal. Everything happens on github.com,
supabase.com, and vercel.com.

### Step 1 — Unzip the file

Right-click `renewal-system.zip` → **Extract All** (Windows) or double-click it (Mac). This just
uses your OS's built-in unzip — no software install. You'll get a `renewal-system` folder.

### Step 2 — Create a GitHub repo and upload the files

1. Go to [github.com](https://github.com) → sign in → click the **+** in the top right →
   **New repository**.
2. Name it (e.g. `renewal-system`), keep it **Private**, don't add a README/gitignore (we already
   have one), click **Create repository**.
3. On the empty repo page, click **uploading an existing file**.
4. Open the `renewal-system` folder you extracted, select **all files and subfolders inside it**
   (not the outer folder itself), and drag them into the GitHub upload box. Modern browsers accept
   whole folders dropped this way.
5. Scroll down, click **Commit changes**. Your code is now on GitHub.

### Step 3 — Create the database (Supabase)

1. Go to [supabase.com](https://supabase.com) → sign in → **New Project**.
2. Pick a name, set a database password (save it somewhere), pick a region close to NZ, create it.
3. Once it's ready: **Project Settings → Database → Connection string**.
4. Copy the **Transaction pooler** string → this is your `DATABASE_URL`.
5. Copy the **Session pooler** (or "Direct connection") string → this is your `DIRECT_URL`.
   Replace `[YOUR-PASSWORD]` in both with the database password you set.

### Step 4 — Deploy on Vercel

1. Go to [vercel.com](https://vercel.com) → sign in with GitHub → **Add New → Project**.
2. Import the `renewal-system` repo you just created.
3. Before clicking Deploy, open **Environment Variables** and add:

   | Name | Value |
   |---|---|
   | `DATABASE_URL` | the Transaction pooler string from Supabase |
   | `DIRECT_URL` | the Session/direct string from Supabase |
   | `NEXTAUTH_SECRET` | any long random string — generate one at [generate-secret.vercel.app/32](https://generate-secret.vercel.app/32) |
   | `NEXTAUTH_URL` | your Vercel URL, e.g. `https://renewal-system.vercel.app` (you can add this after the first deploy once you know the URL, then redeploy) |
   | `SEED_ADMIN_NAME` | your name |
   | `SEED_ADMIN_EMAIL` | your email — this becomes your manager login |
   | `SEED_ADMIN_PASSWORD` | a strong password |
   | `SETUP_SECRET` | another random string you make up — keep this one private |

4. Click **Deploy**. Vercel's build step runs `prisma generate && prisma db push && next build`
   automatically, which creates all the database tables for you — no local commands needed.
5. Once it says "Ready," open the deployed URL. If you hadn't set `NEXTAUTH_URL` yet, go back to
   **Settings → Environment Variables**, add it now using the real URL Vercel gave you, then
   **Deployments → ⋯ → Redeploy**.

### Step 5 — Create your manager (Super Admin) account

Visit this URL in your browser once (replace the domain and token with your own):

```
https://your-app.vercel.app/api/setup/seed-admin?token=YOUR_SETUP_SECRET
```

You should see a message confirming the account was created. This is a one-time bootstrap step —
visiting it again after the account exists just tells you it already exists and does nothing.

### Step 6 — Log in

Go to `https://your-app.vercel.app/login`, sign in with `SEED_ADMIN_EMAIL` /
`SEED_ADMIN_PASSWORD`. You're now the Super Admin. Change your password by creating a new account
for yourself later if you'd rather not keep using the seeded one, or just keep it — it's yours.

From here:
- **Users** (Settings menu) — approve people as they sign in for the first time.
- **Upload** — upload your renewal files (Cactus/Blanket × Renewals/Contract Works).
- **Renewals** — select renewals and choose Assign in the bar at the bottom.

---

## Alternative setup (if you ever do have npm access)

<details>
<summary>Local / CLI steps</summary>

```bash
npm install
npx prisma db push
npm run seed
npm run dev
```

`npm run seed` does the same thing as the `/api/setup/seed-admin` URL above, just from your
terminal instead of a browser.
</details>

---

## Hosting on Google Cloud Run (instead of Vercel)

Added 2026-12-03 as a temporary home while there's no budget for Vercel Pro (Vercel's free plan doesn't allow
business use). Everything is done in the browser. The app, its features and the Supabase database stay exactly the
same; only where the app runs changes. Vercel can keep running alongside until you switch staff over.

How it works: on every push to `master`, Google Cloud Build builds the app from the `Dockerfile` (running the tests
first) and Cloud Run serves it. When a new version starts, `docker-start.sh` runs the same `prisma db push` Vercel ran
on each deploy, in the background: it does nothing when the schema hasn't changed, and it never deletes data (a
change that would lose data stops with a message in the logs instead). Set `SKIP_DB_PUSH=1` to turn this off.

**Before you start:** check your Supabase region (Supabase → Project Settings → General). Run the app in the Google
region closest to it, e.g. Supabase Sydney (`ap-southeast-2`) → Cloud Run `australia-southeast1`; Supabase
`us-east-1` → Cloud Run `us-east4`. Keeping them close keeps pages fast.

1. **Create the project.** Go to console.cloud.google.com, sign in, and create a project called `renewal-system`.
   Add a billing account with the card when asked. New accounts get US$300 in free credits.
2. **Set a budget alert.** Billing → Budgets & alerts → Create budget: all services, amount **US$1**, alerts at 50%,
   90% and 100%. Google emails you the moment anything costs money. (It doesn't stop charges; it warns you.)
3. **Give the company access.** IAM & Admin → IAM → Grant access: your manager's (or IT's) email, role **Owner**.
4. **Create the service from GitHub.** Cloud Run → **Deploy container** → **Service** → choose **Continuously deploy
   from a repository** → **Set up with Cloud Build** (enable the APIs it asks for).
   - Repository provider **GitHub**, sign in, pick `naldisawesome/Renewal-System`.
   - Branch `^master$`, Build type **Dockerfile**, Source location `/Dockerfile`. Save.
   - Service name `renewal-system`, the region you picked above.
   - Authentication: **Allow public access** (the app has its own Google sign-in).
   - Billing: **Request-based**. Scaling: minimum instances **0**, maximum **3**.
   - Containers → Settings: port **8080**, memory **1 GiB**, CPU **1**, request timeout **300** seconds.
   - Containers → Variables & secrets: add every variable from Vercel (Vercel → Settings → Environment Variables)
     with the same names and values: `DATABASE_URL`, `DIRECT_URL`, `NEXTAUTH_SECRET`, `GOOGLE_CLIENT_ID`,
     `GOOGLE_CLIENT_SECRET`, `CRON_SECRET`, `PM_URL`, `PM_API_TOKEN`, `PM_PROJECT_KEY`, and any email and owner
     settings you have (`RESEND_API_KEY`, `EMAIL_FROM`, `OWNER_EMAIL`, `ALLOWED_EMAIL_DOMAINS` …). Leave
     `NEXTAUTH_URL` and `APP_URL` for step 5.
   - Create. The first build takes about 5–10 minutes (Cloud Build → History shows progress).
5. **Set the address.** When it's ready, copy the service URL at the top (it ends in `.run.app`). Edit & deploy new
   revision → Variables: add `NEXTAUTH_URL` and `APP_URL`, both set to that URL (no slash at the end). Deploy.
6. **Allow Google sign-in on the new address.** In the Google Cloud project that holds the app's sign-in client
   (APIs & Services → Credentials → the OAuth 2.0 client used for `GOOGLE_CLIENT_ID`), add:
   - Authorized JavaScript origins: `https://<your-url>.run.app`
   - Authorized redirect URIs: `https://<your-url>.run.app/api/auth/callback/google`
   Keep the Vercel ones until you've switched over.
7. **Move the daily job.** Cloud Scheduler → Create job: name `renewal-deadlines`, same region, frequency
   `0 19 * * *`, time zone **UTC** (the same time as on Vercel). Target type **HTTP**, URL
   `https://<your-url>.run.app/api/cron/deadlines`, method **GET**, add header `Authorization` with the value
   `Bearer <your CRON_SECRET>`. Create, then **Force run** once; Settings → System health should show it ran.
   Running on both Vercel and Google on the same day is safe: the job never sends the same reminder twice.
8. **Check it.** Sign in on the new address and open My renewals, a policy, Insights and Settings → System health.
   Both addresses use the same database, so everything you see is the same live data.
9. **Switch over.** Send staff the new address. After a few days with no problems, remove the project from Vercel
   (or disconnect its Git repository) and remove the old Vercel addresses from the sign-in client.
10. **Keep storage free.** Artifact Registry → `cloud-run-source-deploy` → Cleanup policies: keep the **2** most
    recent versions and delete the rest, so old builds don't pile up.

**Costs:** at our usage the Cloud Run free tier (2 million requests and 180,000 vCPU-seconds a month) covers it.
Regions outside North America (like Sydney) are priced a little higher and data sent to browsers there isn't in the
free allowance, so expect cents rather than dollars at most. The US$1 alert will tell you either way. The first page
after a quiet spell takes a few seconds longer while the app starts.

**Moving to a company account later** is just a billing change (Billing → Account management → Change billing on
the project). Nothing is rebuilt or moved.

---

## Day-to-day usage

**As the manager (Super Admin):**
1. **Upload** — pick Company + Book, upload the file, check the preview, then save.
2. **Users** — approve anyone who has signed in and is waiting on you.
3. **Renewals** — filter, select renewals, choose who in "Assign to…" (or share them evenly) and click Assign.
4. **Board** and **Insights** — the pipeline at a glance, and the forecast and reports. **Insights → By adviser**
   lists every adviser side by side (policies, still open, overdue, forecasted sales with a bar, secured/renewed
   and its %), with "Not assigned" last. Choose a name (or the Adviser filter) to see that adviser's figures,
   forecast by renewal month, where their policies stand, and their policies, 50 at a time, soonest renewal first,
   each linking to the policy. "Open in Renewals" opens the same list in Renewals for exporting or reassigning.
   The month and date filters apply to everything on the page.
5. **Transfer requests** (Settings) — approve or decline advisers' requests to take over a client's policy.

**As an adviser:**
1. Register at `/register`, wait for approval.
2. Once approved, **My Renewals** shows everything assigned to you, 50 at a time (Previous / Next under the
   list), with status tabs, the deadline band, and filters for search (updates as you type), portfolio, book and
   renewal month.
3. Open a renewal to update its status (Needs quote → Quoted → Contacted → Renewed/Cancelled/Lapsed)
   and leave notes for the manager or your future self.
4. If the same client has a policy with someone else, open it from "Other policies for this client" and use
   **Request transfer**. You'll get a notification when an admin approves or declines it.

---

## How the file mapping works

The parser (`src/lib/excelParser.ts`) reads these columns from your export, matched by header
name so column order doesn't matter:

`Client Name`, `Id`, `Classification`, `Reference Code`, `Policy Number`, `Class of Risk`,
`Policy Description`, `Insurer`, `Sales Team`, `Service Team`, `Policy Team`,
`Auth. Rep & Prod. Broker`, `Start Date`, `Renewal Date`, `Payment Plan`, `Invoice Total`,
`Policy Category 1`.

Rows missing a Client Name or Policy Number (blank/group-separator rows in the raw export) are
skipped automatically and reported in the upload result.

If your source system ever renames a column, update the `HEADER_MAP` at the top of
`src/lib/excelParser.ts` — it's a one-line change per column.

## Project structure

```
prisma/schema.prisma        Database schema (Users, Renewals, Comments, UploadBatch, FeatureFlag, ...)
prisma/seed.ts              Creates the first Super Admin account
src/lib/excelParser.ts      Maps raw export rows to Renewal records
src/lib/auth.ts             NextAuth config (credentials login, roles, status checks)
src/middleware.ts           Route protection (admin vs adviser areas)
src/app/admin/*             Manager-only pages (upload, allocate, users, all renewals)
src/app/workspace/*         Adviser / underwriter pages (my list, board, calendar, dashboard)
src/app/admin/tools         Admin tools page; admin/features is the owner-only switches page
src/lib/features.ts         Every switchable feature; featureFlags.ts holds the on/off and owner logic
src/app/renewals/[id]/*     Shared renewal detail + status + comments
src/app/api/*               Route handlers backing all of the above
```
