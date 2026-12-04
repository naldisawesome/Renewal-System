# Update 2026-12-04: advisers see all renewals, open only their own

- New **All renewals** page for advisers (`/workspace/all`, in their top menu). Every renewal in Cactus and Blanket,
  50 per page, with search, portfolio, book and month filters. Shows client, policy, renewal date, portfolio,
  insurer, current adviser and status.
  - Their own policies: **Open**. These are the only policies an adviser can open.
  - Anyone else's open policy (or an unassigned one): **Request transfer**, with an optional reason. Super Admins
    approve or decline on Transfer requests, as before. Waiting requests show "Requested <date>" with Cancel; a
    declined request shows when, with the admin's note on hover.
  - Finished policies (renewed, cancelled, lapsed) can't be requested.
- Advisers can no longer open (view only) another adviser's policy, even for a client they look after. A link to
  one takes them to All renewals with that policy searched. On their own policy, the client's other policies still
  show who holds them, without a link.
- Transfer requests are no longer limited to clients the adviser already looks after.
- The "Transfer requests" feature switch covers the All renewals page too. The old view-only TransferCard is removed.
- No database changes. Tests: 235.

---

# Update 2026-12-04: Party mode moves even with "Reduce motion" on

- Fix: on computers with reduced animations switched on (Windows "Show animations" off, or Reduce motion on a Mac),
  the party scene stood still. Party mode is something each person turns on themselves, so it now always moves:
  dancing kiwis, conga line, flying carpet, disco ball and confetti. Everything else in the system still respects
  the reduced-animation setting.
- No database changes.

---

# Update 2026-12-04: Party mode

- New **Party mode** switch in Settings → Feature switches (Admin group). It starts **off** and isn't counted as
  "switched off". While it's on, the owner can write an occasion message (e.g. "Merry Christmas from the team!").
- While it's on, everyone gets a **party button** in the top bar. Each person turns the party on or off for
  themselves (remembered in their browser):
  - a confetti burst in the Blanket and Cactus colours,
  - the scene from the Blanket Cover mock-up, **without the bosses**: disco ball, party glow, dancing kiwis and a
    kiwi conga line, the flying Blanket carpet with a dancing cactus, and the party badge (shows the occasion
    message, or "KIWI + CACTUS PARTY"; click it for more confetti),
  - confetti pops on button clicks, 🎉 after page titles and 🥝 around the tab title.
- Nothing in the scene blocks clicks. Not printed.
- Switching the feature off removes the button and the scene for everyone.
- Feature switches can now start off (`defaultOff`) and show their message box while on (`onMessage`) in
  `src/lib/features.ts`.
- Code: `src/components/PartyMode.tsx`, `src/components/partyScene.ts`, styles at the end of `src/app/globals.css`.
- No database changes (the switch uses the existing feature switches table). Tests: 234 (new `partyMode.test.ts`).

---

# Update 2026-12-04: easier to read in light mode

- After the recolour, grey text (labels, table headings, second lines, counts) was too faint in light mode. The grey
  shades are now darker (`slate-300` to `slate-700` in `tailwind.config.ts`, and `--muted` / hairlines in
  `globals.css`), so secondary text has at least 6:1 contrast on the page background. Brand colours unchanged.
- Colours only: no layout, feature or database changes.

---

# Update 2026-12-04: recoloured to the Blanket and Cactus brands

- Colours taken from blanket.co.nz and hicactus.com:
  - **Blanket navy `#083D77`** is the main colour: buttons, links, the current page and charts (Tailwind `brand-*`).
  - **Cactus midnight `#13143E`** fills the sign-in panel and the floating actions bar (Tailwind `ink-*`).
  - **Cactus orange `#C8693A`** marks Cactus policies and the current month on the sign-in panel (Tailwind
    `cactus-*`; `#B0582C` on text so small labels stay readable).
  - Greys now have a faint navy tint instead of green.
- Portfolio labels: navy for Blanket, orange for Cactus. Team chips on Users: Domestic navy, Commercial orange.
- "Due soon" warnings are golden amber so they can't be confused with Cactus orange; renewed stays green and overdue
  stays red. Dark mode uses lighter versions of the same colours on deep navy.
- Colours only: no layout, feature or database changes.

---

# Update 2026-12-03: role changes apply without signing out

- Fix: after a Super Admin changed someone's role, that person had to sign out and back in before it took effect.
  Now their open page notices within about a minute and takes them to the home page for the new role (for example
  an adviser made a Manager lands on My team), with the right menu. No sign-out needed.
- Suspending or deleting someone now also takes them to the sign-in page within about a minute, instead of only when
  they next click something.
- How: open pages re-check the session every 45 seconds and when the tab comes back into focus
  (`src/components/Providers.tsx`), the account is re-read from the database at most every 30 seconds
  (`src/lib/auth.ts`), and the new `src/components/RoleWatcher.tsx` moves the person when their role changes.
  A role change no longer ends the person's session.
- No database changes. No screen changes.
- Tests: 232 (new `roleWatcher.test.ts`).

---

# Update 2026-12-03: ready to host on Google Cloud Run

- The app can now also run on **Google Cloud Run**, as a temporary home while there's no budget for Vercel Pro.
  Nothing changes on Vercel; both can run side by side on the same database while you switch over.
- New files: `Dockerfile` (tests, then builds the app into a small container), `docker-start.sh` (starts it and brings
  the database schema up to date in the background, exactly as Vercel's build did; never deletes data; skip with
  `SKIP_DB_PUSH=1`), `.dockerignore`. `next.config.js` builds a standalone server only when `NEXT_OUTPUT=standalone`
  is set (the Dockerfile sets it; Vercel doesn't).
- The daily deadline job moves to **Cloud Scheduler**, calling the same `/api/cron/deadlines` with the same
  `CRON_SECRET`.
- Step-by-step browser-only setup, costs and switch-over: README → "Hosting on Google Cloud Run".
- No database changes. No screen changes.

---

# Update 2026-12-03: teams and a Manager view (Domestic / Commercial)

- **Teams.** Settings → Users → Edit now has Domestic and Commercial tick boxes. An adviser can be in one team, both,
  or none. The Users list has a new **Team** column.
- **New Manager role.** Pick "Manager" as the role and tick which team(s) they manage. A manager's menu has one page,
  **My team**:
  - The team's forecasted sales, policies (and how many advisers), secured/renewed with its %, and overdue and still
    open.
  - Each adviser side by side (policies, still open, overdue, forecast with a bar, secured %), with the same month,
    date and adviser filters as Insights.
  - Select a name to see that adviser's figures, forecast by month, where their policies stand and their policies.
  - A Domestic / Commercial switch when they manage both teams. With no team set yet, the page says to ask a Super
    Admin.
  - Their team's policies open **view only**. Find a renewal only finds their team's policies. Managers can't reach
    the admin pages or My renewals.
- **Insights → By adviser** (Super Admins) has an Everyone / Domestic team / Commercial team filter.
- Changing teams is recorded in the Audit log ("Teams changed"). Changing someone to Manager signs them out once, so
  the new access applies straight away (as for any role change).
- The By adviser views were moved into `src/components/insights/AdviserViews.tsx` so My team and Insights share them.
- **Database (approved by Reynald):** new role value `MANAGER`, new type `Team` (DOMESTIC, COMMERCIAL), and two new
  fields on users, `teams` and `managesTeams`, both starting empty. Nothing existing changed.
- Tests: 231 (new `teams.test.ts`).

---

# Update 2026-12-01: Insights by adviser

- New **By adviser** tab in Insights for managers checking their team.
  - **Team overview:** each active adviser's policies, still open, overdue and open, forecasted sales (with a bar
    to compare at a glance) and secured/renewed with its %. Sorted by forecast; "Not assigned" is last, and
    former advisers who still hold renewals are shown as "(inactive)".
  - **One adviser** (select a name, or use the Adviser filter): forecasted sales, policies, secured/renewed,
    overdue and still open; forecast by renewal month; where their policies stand; and their policies (client,
    policy number, insurer, portfolio, renewal date with "overdue" / "due in", status, invoice total), 50 per page,
    soonest first, each opening the policy. "Back to the team" and "Open in Renewals" (to export or reassign).
  - The month and date filters apply to everything on the page.
- No database changes. Super Admins only, under the existing "Dashboards" switch.

---

# Update 2026-12-01: see who's online on the Users page

- New **Online** column on Settings → Users (Super Admins only), and a dot on each person's avatar:
  - **Online** (green): the system is open and they've clicked, typed or scrolled in the last 15 minutes.
  - **Idle** (amber): open but no activity for 15 minutes or more, e.g. "Idle for 27 min".
  - **Offline**: the system is closed or their computer is asleep, e.g. "Last seen 2 h ago" or "Not seen yet".
- How it works: every open tab quietly tells the server once a minute that it's open, and whether there was any
  activity since the last minute. Three missed minutes means offline. The Users page updates itself every minute.
- Fix: the "Assigned" heading on the Users page now lines up with its numbers.
- **Database: two new fields on users, `lastSeenAt` and `lastActiveAt`** (approved by Reynald). Both start empty and
  fill in as people use the system; nothing existing changed. They're written without touching the user's
  "updated" time.
- Tests: 225 (new `presence.test.ts`).

---

# Update 2026-11-30: client bookings and renewal invitations

- **Bookings page for advisers** (new "Bookings" in the top bar). Set up your booking page once: your link
  (`/book/your-name`), meeting name, how you'll meet, a note for clients, length, gap between meetings, minimum notice,
  how far ahead, time zone and your hours for each weekday. You can switch it off any time ("Taking bookings").
  Upcoming appointments are listed with Add to calendar and Cancel; afterwards each one asks "How did it go?"
  (Done / No-show). Past and cancelled ones are folded away underneath.
- **Public booking page** for clients (no sign-in): choose a day (7 at a time, Earlier / Later), choose a time,
  enter name, email, optional phone and notes, confirm. The confirmation has "Add to my calendar". If someone else
  takes the time first, the client is told and shown fresh times. When opened from a policy's link, the page shows
  the policy number and renewal date, the portfolio name (Cactus or Blanket) and pre-fills the client's name.
- **Client booking card on each policy.** Shows the next appointment. For the policy's adviser: **Send renewal
  invitation** (fills in the client, policy, insurer, renewal date, the policy's own booking link and your name, then
  opens it in your Gmail, another email app, or copies it) and **Copy link**. Preparing an invitation is recorded in
  the policy history. Without a booking page yet, the card links to set one up.
- **Linked to the policy:** each policy link is signed, so a booking from it is attached to that policy (shown on the
  card, recorded in history, adviser notified). Links can't be edited to point at another policy, and a link for a
  policy that has moved to another adviser books with no policy attached.
- **Safety:** no double-booking (checked again at the moment of booking), minimum notice enforced on the server,
  8 bookings per hour per connection, a hidden bot trap. Only the adviser (or a Super Admin) can change an appointment.
- **Not yet:** clients aren't emailed automatically (no email service set up), and appointments don't go into Google
  Calendar (each has an Add to calendar file). The invitation wording is a placeholder until the team's template arrives.
- **Database: two new tables, `BookingPage` and `Appointment`** (approved by Reynald). Nothing existing was changed;
  Vercel's build creates them automatically. System health checks both. New feature switch "Client bookings".
- Tests: 219 (new `booking.test.ts` for times, time zones, signed links and invites; `bookingRoutes.test.ts` for
  booking, double-booking, forged links, bots and who can change an appointment).

---

# Fix 2026-11-20: bug report confirmation shows the full task number

After sending a bug report or request, the confirmation said "in the project tracker as RNL" without the number.
The task was created correctly; the Renewal System was reading the wrong field from Not-Jira's reply (it returns
the full key, e.g. RNL-12). It now shows the full task number. No database changes.

---

# Update 2026-11-20: Report a bug or request a change, sent to the project management system

- **New bug icon in the top bar** for everyone. It opens a form with two choices, "Something's wrong" and "I'd like
  a change", then a short title, what happened (or what they'd like), optional "what did you expect" and "steps to
  make it happen again" for bugs, and how urgent it is (Low / Medium / High).
- **Filed straight into Not-Jira-System** in the RNL project through its REST API (`POST /api/v1/tasks`). Bugs
  become Bug tasks with severity and the expected / actual / steps / environment fields filled; requests become
  Feature tasks. Priority follows the urgency. The task description includes who sent it, the page, the NZ time and
  the browser. The person sees the task number (e.g. RNL-142).
- **Nothing gets lost:** if the tracker can't be reached or the connection isn't set up, the report is saved in
  Problems (Settings → System health) with everything they wrote, and the person is told it was kept for the admin.
- **System health** has a new check, "Bug reports to project management": not set up / sending to RNL / the reason
  it fails.
- New Vercel settings: `PM_URL`, `PM_API_TOKEN`, optional `PM_PROJECT_KEY` (defaults to RNL). New feature switch
  "Report a bug or request a change" (on by default). 10 reports per person per hour.
- Fix: the transfer cards and the selected urgency option used a colour shade that doesn't exist in the palette, so
  they showed light in dark mode. They now use the dark brand shade.
- No database changes. Tests: 198 (new `feedback.test.ts`).

---

# Fix 2026-11-19: My renewals search works as you type

The search box on My renewals now updates the list a moment after you stop typing (or straight away on Enter),
instead of waiting until you click out of the box. The cursor stays in the box, and clearing it with the × shows
the full list again. No database changes.

---

# Update 2026-11-19: My renewals shows 50 at a time, with filters, and fits the screen

- **50 per page.** My renewals now lists 50 renewals at a time, soonest first, with "Showing 1–50 of 444" and
  Previous / page numbers / Next under the list. Export to Excel still exports everything that matches the filters.
- **Filters** above the list: search (client, policy number or insurer; a pasted "Policy" label is ignored),
  portfolio (Cactus / Blanket), book (Renewals / Contract works) and renewal month (with how many in each).
  "Clear filters" appears when any are set. They work together with the status tabs, the deadline band and
  "follow-ups due", and every change goes back to page 1.
- **No more sideways scrolling.** The Month column is gone (the renewal date already shows it), "5d overdue" and
  "Stuck" now sit under the date instead of beside it, and long client and insurer names are shortened (the full
  name shows on hover). On narrower screens Insurer (under 1280px) and Follow-up (under 1024px) are hidden; phones
  keep the card view.
- No database changes. Tests: 191 (new `workspaceFilters.test.ts`).

---

# Update 2026-11-19: view other policies of a client and request a transfer

- **Advisers can open a client's other policies, view only.** If an adviser looks after any policy for a client,
  they can open that client's other policies (Cactus and Blanket) from "Other policies for this client", which now
  also shows who holds each one. On those pages they can read everything but can't change status, details,
  follow-ups or add notes (the server refuses these too, not just the screen).
- **Request transfer.** A "View only" card on the page has **Request transfer** with an optional reason. While it's
  waiting the adviser sees "Transfer requested … Waiting for an admin" and can cancel it; if it was declined they
  see who declined it and why.
- **Admins approve.** Super Admins get a notification, a "N transfer requests are waiting" line on Renewals, a new
  **Settings → Transfer requests** page (waiting requests with Approve / Decline and an optional note, plus recently
  decided ones), and an Approve / Decline card on the renewal page itself. Approving moves the policy to the
  requester as adviser (Not assigned becomes Needs quote; status, notes and underwriter otherwise unchanged),
  notifies the requester and the previous adviser, and closes any other waiting requests for that policy.
  Requests to an adviser who is no longer active, or for finished policies, are refused.
- Recorded in the renewal history and the Audit log (Transfer requested / approved / declined). New feature switch
  "Transfer requests" (on by default). System health now also checks the transfer requests table.
- **Database: one new table, `TransferRequest`** (approved by Reynald). Nothing existing was changed; Vercel's build
  creates it automatically (`prisma db push`).
- Tests: 187 (new `transfers.test.ts`: who may ask, duplicates, cancelling, approve/decline effects, admin only).

---

# Update 2026-11-19: simpler renewal page, no tabs

- **Activity is the main column.** Notes, changes and the note box are on the page straight away; no more switching
  between Activity and Policy details tabs.
- **Right column:** status with its one action, the next follow-up, the policy details as a simple list (nine
  everyday fields, "Show all 15 details", Edit), then the client's other policies.
- **Removed:** the Latest note box (Activity is visible anyway), the red "At risk" and "Stuck" banners (the Due
  figure is already red when overdue, and a small "Stuck" tag now sits beside it), and the "At this step" figure.
- `src/app/renewals/[id]/DetailTabs.tsx` is now an empty stub (listed in `DELETE-THESE-FILES.txt`). No database
  changes.

---

# Update 2026-11-19: database check shows every part

On Settings → System health, "Database connection" now opens like an accordion. Inside, each part of the database
(users and accounts, renewals, notes, history, status changes, notifications, uploads, audit log, announcements,
problems, settings, feature switches, sign-in protection, and the unused saved views) is read separately and shows
Reachable with its time, Slow, or what is wrong ("Table missing, the database may be out of date", "No permission
to read", "Not reachable"). The row's summary says how many parts fail, and it opens by itself when one does.
Each check reads a single row, so it stays quick. No database changes. Tests: 173.

---

# Fix 2026-11-19: copying a policy number no longer adds "Policy"

- Copying the policy number from a renewal page no longer brings a hidden "Policy" label with it.
- The search boxes (Find a renewal, the Renewals list search and the agent's search) now ignore a leading
  "Policy", "Policy number" or "Policy no." in front of a policy number, so pasting "PolicyP000799996SVU" or
  "Policy number: DPK5737596" still finds it. Client names that start with "Policy" are left alone.
- No database changes. Tests: 172.

---

# Update 2026-11-19: policy number stands out on the renewal page

The policy number under the client's name is now larger and bold, with the insurer beside it. No database changes.

---

# Fix 2026-11-19: Clear filters on Renewals now really clears

Clearing the filters (or removing the last filter chip, or turning off a due-date stop) on Renewals used to bring
the same filters straight back, because the page restored the "remembered filters" before the memory had been
updated. The new choice is now saved the moment you click, so clearing shows every renewal and opening Renewals
later from the menu remembers the cleared state. No database changes. Tests: 166.

---

# Update 2026-11-19: room for the company AI agent

Ready for IT to plug the company AI agent in. Nothing happens until it is set up in Vercel, so this deploy changes
nothing for anyone.

- **The system tells the agent** when renewals are added by an upload, assigned or moved, change status (including
  outcomes), get a note, or get a follow-up date. Each is a JSON POST to the agent's address, optionally signed
  with a shared secret.
- **The agent asks the system** (read-only): it can list renewals by search, status, due date, adviser or
  underwriter, and open one renewal with its last 20 notes. It can't change anything.
- **Settings → AI agent** (Super Admins) shows whether each side is set up, which events are sent, a "Send a test"
  button, and the setup details to hand to IT. Keys and addresses are never shown.
- **Feature switches** has a new "AI agent connection" switch for the owner.
- Sending never slows down or breaks what someone is doing: it waits at most 3 seconds, and failures appear on
  System health.

**Vercel settings (when IT is ready):** `AI_AGENT_WEBHOOK_URL`, optional `AI_AGENT_SECRET`, optional
`AI_AGENT_EVENTS`, and `AI_AGENT_API_KEY`. Redeploy after setting them.

No database changes. 164 tests (new: agent connection, and the access test now covers the agent routes).

---

# Update 2026-11-19: renewal page shows the latest note

- The progress track and "Next step" panel at the top of a renewal are removed (they repeated what the CRM shows).
  In their place is the **latest note**: what it says, who wrote it and when, and how many earlier notes are in
  Activity. With no notes yet it says so.
- The status box on the right is unchanged.
- No database changes. `src/components/StageTrack.tsx` is now an empty stub (listed in `DELETE-THESE-FILES.txt`).

---

# Update 2026-11-13: uploads only add, and a faster file reader

## After you deploy
- **No database changes** and no new settings.

## Uploads only add
Every upload now only adds what is missing. A renewal or contract works already in the system is never changed or
removed: its details, status, adviser and underwriter, follow-up and notes stay exactly as they are. So renewals
gathered months ahead and already allocated are safe when the month is pulled again.

The Upload page asks "What this upload does":
- **New renewals and contract works** (the normal choice): adds every row in the file that isn't in the system yet.
- **New contract works only**: adds only contract works that aren't in the system yet; renewal rows are left out.

The preview shows how many new renewals and new contract works will be added and how many rows are already in the
system, with examples. The button reads "Add N new rows". The page remembers the last choice in your browser.

**How "already in the system" is decided:** same Id as a stored record, or the same policy number, renewal date
and description as one stored under either Renewals or Contract Works (so a line filed under the other type
earlier is not added twice). Two identical new lines in one file are both added.

**Safety:** saving only inserts new rows (in batches of 1,000). The server refuses to save if a plan would ever
change an existing record, and a test runs the real upload route against a recording database to confirm it makes
no update or delete calls.

**This replaces the old "refresh" behaviour.** Previously a re-upload also updated details of existing records
(insurer, invoice total, renewal date and so on, never allocation or status). That no longer happens. If a detail
changes at source, edit it on the renewal page.

Recent uploads labels "Contract works only" uploads. Undo removes only what that upload added and keeps anything
someone has already started on.

## Faster, more forgiving file reader
- Reads only the first sheet, keeps cells as plain values (no formatting, styles or formulas) and works out which
  column feeds which field once per file instead of once per cell.
- Measured on generated exports of the same shape as yours (30 columns), with identical results to the old reader:
  20,000-row .xlsx 2.3 s to 1.0 s; 20,000-row .csv 1.0 s to 0.18 s.
- Matching against stored records now reads only the six fields needed to recognise them, not whole records.
- The heading row no longer has to be the first row: the reader looks through the first 15 rows for the row that
  names Client and Policy Number, so exports with a title or a run date above the table work as they are.

## Tests
154 unit tests (was 147): add-only rules for both choices, allocated records left alone, duplicate lines in one
file, heading-row detection, and the insert-only check on the real upload route.

---

# Update 2026-11-12: redesign

## After you deploy
- **No database changes.** Nothing was added, changed or removed. The saved-views table and two unused user columns
  are left exactly as they are.
- **No new Vercel settings.**
- Optional: delete the files listed in `DELETE-THESE-FILES.txt` on GitHub. They are empty stubs, so the build works
  either way.

## New look
- Calm interface in the original colours (cool paper, jade accent) with a dark mode; one typeface (Instrument Sans).
- **Top bar**: Renewals, Board, Upload, Insights, and a Settings menu (Users, Announcements, Audit log, System
  health, Feature switches), with Find a renewal, notifications and your account on the right. On phones it
  becomes a slide-in menu.
- **Find a renewal (Ctrl+K or ⌘K)** from anywhere: type a client name or policy number and press Enter. Advisers
  and underwriters only find their own renewals.

## Renewals list
- **Due-date stops** across the top (Overdue, Today, 1 to 3, 4 to 7, 8 to 14, 15 to 30 days). Click one to filter;
  click it again to clear. They replace the totals boxes and the month strip. The renewal month is now a filter.
- **Eight columns instead of twelve**: client and policy share a cell, adviser and underwriter share a cell.
- **Actions bar at the bottom** when rows are selected: Assign (to a person, remove, or **share evenly** between all
  advisers or underwriters), an optional **hand-over note**, Set follow-up, Delete.
- **Move someone's renewals** is a button on this page (with an optional hand-over note).
- A hand-over note is saved as a normal note on each renewal ("Hand-over note: ..."), so the new owner sees it in
  Activity. No new database field.

## Renewal page
- **Progress track** and a **Next step** sentence written for whoever is looking, with their one action beside it.
- Key facts in one strip. **Activity** and **Policy details** are tabs (Activity first); details show the nine
  everyday fields with "Show all 15 details".

## Insights
- Dashboard and Reports are one page with three tabs: Forecast, Time at each step, Outcomes.

## Advisers and underwriters
- Underwriters see "N waiting for your quote" on the Today line.

## Removed (screens and code only)
| Removed | Use instead |
|---|---|
| Calendar view | Board, or the Deadline filter |
| Dashboard widget picker | Everyone gets the standard tiles |
| Saved views | The list remembers your last filters |
| "What's new" notice | Announcements |
| Allocate page | Assign, share evenly and Move someone's renewals on the Renewals list |
| Admin tools page, Overview page | The Settings menu; due-date stops and Insights |
| Target-GWP column in the Excel export | (the feature was removed earlier) |

Old addresses (`/admin`, `/admin/allocate`, `/admin/tools`, `/workspace/calendar`) redirect to the new place.
Feature switches no longer lists Calendar, Saved views, What's new or Admin tools.

## Deliberately not removed
- **Password sign-in code.** It stays switched off by the existing setting rather than deleted: it cannot be tested
  here against real sign-in, and a mistake in that code would lock everyone out. The first-admin setup link also
  depends on it.

## Motion
The progress track draws itself and the current step lands when a status changes; the due-date bars grow in; the
actions bar and dialogs rise in; the phone menu slides in. All of it is switched off by "Reduce motion".

## Checks
147 unit tests pass and the typecheck is clean. Not run against a live database or a deployed copy.

---

# Update 2026-11-10: fixes from the QA audit, owner-only Feature switches, simpler statuses

## After you deploy
1. **Database:** two additions apply automatically on build: a `FeatureFlag` table and a `User.isOwner` column.
2. **Recommended Vercel setting:** `OWNER_EMAIL` = your sign-in email (Settings → Environment Variables, then
   redeploy). It decides who owns Feature switches.

## What changed
- **Statuses:** "Assigned" and "In Progress" are one step, **Needs quote**; "Unassigned" is **Not assigned**.
  Adviser and underwriter screens use matching wording ("Waiting for the underwriter's quote" / "Quote needed from
  you"). Existing In Progress renewals still work.
- **Renewals list:** one Filters button, remembered filters, bulk Assign, bulk follow-up, Stuck tag, quick notes,
  Target/Actual GWP cards removed. Reports "Missing details" and "Data checks" removed.
- **Admin tools** page; menu slimmed (Allocate and Audit log/System/Announcements moved under it).
- **Feature switches** (owner only) and a **What's new** notice.
- **Users:** name and email can't be edited (Google sign-in); the server rejects such changes too.

## Fixes from the QA audit of 2026-11-10 (see qa-reports/DEFECT-REGISTER.md)
| ID | Fix |
|---|---|
| D-01 | Remembered filters no longer cut a search short at `&`, `+` or `=` |
| D-02 | The Board no longer sends people to a switched-off Calendar |
| D-03 | The "change your password first" lock now covers notifications, account, problems and sign-in-methods APIs |
| D-04 | One plain-wording label and one colour for Assigned/In Progress for advisers and underwriters; unused leftover code removed |
| D-05 | The Board/Calendar tab switch hides the tab of a switched-off feature |
| D-06 | Allocate only changes, logs and counts renewals that still exist |
| D-07 | The Assign control is hidden while Allocation tools is switched off |
| D-08 | The owner claim is one atomic statement and, without `OWNER_EMAIL`, needs a unique name match |
| D-09 | An upload now updates the renewal date of an Id-matched renewal (never over a hand-edited date; a blank cell never erases one) |
| D-10 | README brought up to date |

## Tests
147 unit tests (was 53): new tests for each fix, the upload date rule, and one that runs every API route for
access rules. `vitest.config.ts` added so tests can use the `@/` imports.

## Not changed (decisions for you)
ESLint was not added (turning it on can make Vercel builds fail on style warnings); the all-or-nothing upload
apply and vendoring the xlsx package remain open; delete `src/app/api/notifications/stream/route.ts` on GitHub by
hand.

---

# Update: follow-ups, safer uploads, moving renewals, reports, phone app, email, problems, backups, staging

## After you deploy

1. **Database changes run automatically**: new columns on Renewal and User, and four small new tables
   (StatusChange, UploadChange, ProblemEvent; AppSetting was added with Google sign-in). Nothing is lost and nobody
   is signed out.
2. **Optional settings in Vercel** (Settings, Environment Variables, then redeploy). The System page shows which
   are set.

| Name | What it turns on |
|---|---|
| `CRON_SECRET` | The daily job: deadline reminders, follow-up reminders and the morning email (already listed in the last update) |
| `RESEND_API_KEY`, `EMAIL_FROM` | Sending email: the morning email and problem alerts. See "Email" below |
| `APP_URL` | The address people open, e.g. `https://renewals.vercel.app`, used for links in emails |
| `APP_ENV=staging` | Only on a staging copy: shows a "Staging copy" banner and sends no emails |

## What's new

**Follow-ups.** Each open renewal has a "Next follow-up" date and short note (renewal page, right-hand side). On
the day, the adviser and underwriter get a bell reminder, and it's in their morning email. My renewals shows
"N follow-ups due" as a filter and a Follow-up column.

**Uploads: check first, then save, and undo.**
- Choosing a file now shows a check first: how many renewals are new, which will change (and which fields), which
  are already up to date, and which columns in the file aren't used. Nothing is saved until you choose
  **Save this upload**.
- **Recent uploads** lists the last 10. The most recent can be undone: renewals it added are removed (unless
  someone has already started on them), and values it changed are put back (unless someone changed them again
  since).
- The upload now recognises more column names (e.g. "Insured", "Policy No", "Expiry Date", "Premium") and client
  contact columns ("Contact", "Email", "Phone", "Address"). The check shows any columns still not used; send me a
  sample with dummy data if important columns are listed there.

**Move someone's renewals.** Allocate, **Move someone's renewals**: choose adviser or underwriter, from whom
(including people no longer active), and to whom. It shows how many will move. Status, notes and history stay;
the person taking over gets one notification, and each renewal's history records the move.

**All renewals pages.** 100 per page with Previous and Next; totals and Excel export still cover every match.

**Quoted premium.** "Mark as quoted" now asks for the quoted premium. It shows on the renewal page with the change
on last year's invoice, starts off the renewed premium when the adviser records the outcome, and is in the export.

**Reports** (new page, Super Admins):
- *Time at each step*: average days at Assigned, In progress, Quoted and Contacted over the last 90 days, by
  person, and the renewals waiting longest at their current step. It measures status changes made from this
  update on, so it fills up over the coming weeks.
- *Missing details*: how many renewals have no renewal date, insurer, invoice total, class of risk, contact name,
  email or phone, or underwriter. Each line opens those renewals in All renewals.

**Phones.** Renewal lists show as cards on small screens. The app can be installed: on Android, Chrome offers
"Install app"; on iPhone, Safari, Share, Add to Home Screen. It opens full screen with its own icon. With no
connection it shows a "You're offline" page; nothing about clients is stored on the phone.

**Morning email** (weekdays, about 8am NZ, once email is set up). Advisers and underwriters: their follow-ups due,
renewals at risk, and those due within 7 days, sent only when there's something. Super Admins: renewals at risk,
unassigned renewals due within 14 days, people waiting for approval, and open problems. Anyone can turn it off in
their profile (their name, top right).

**Problems.** When someone hits an error in the app, it's recorded and shown on the new **System** page (repeats
are counted on one line), the Overview shows a notice, and Super Admins get one email per new problem. People see
a friendly "This page didn't load" screen with a reference to quote.

**Backup download.** System, **Download backup**: one Excel file with every renewal, user (no passwords), note,
history entry, upload and the audit log. It holds client details, so store it where only managers can open it.

## Email (Resend)

1. Sign up at resend.com (the free plan covers this).
2. Domains, Add domain: use a domain you control, e.g. `blanket.co.nz` or a sub-domain like `mail.blanket.co.nz`.
   Resend shows DNS records; whoever manages that domain's DNS adds them. Wait until it says Verified.
3. API Keys, Create API key (sending access).
4. In Vercel add `RESEND_API_KEY`, and `EMAIL_FROM` = `Renewal System <renewals@your-verified-domain>`, plus
   `APP_URL`. Redeploy. The System page should show "Emails can be sent: Set up".

## Checking your backups (do this once)

1. Supabase, your project, **Database, Backups**: check which backups your plan keeps and for how long. If it shows
   none, your plan doesn't include them; the in-app **Download backup** (weekly, say) is then your copy.
2. Test a restore once, so you know it works before you need it: create a new, empty Supabase project, restore
   the latest backup into it (or, for the Excel backup, check the file opens and the Renewals sheet is complete),
   and look at a few renewals. Then delete the test project.

## Setting up a staging copy (for testing changes before staff see them)

1. Supabase: create a second project, e.g. "Renewal System staging". Copy its connection strings.
2. GitHub (web): create a branch named `staging` from main (branch menu, type `staging`, Create branch).
3. Vercel: Add New, Project, import the same repository again, name it e.g. `renewals-staging`. In its
   Settings, Git, set the Production Branch to `staging`.
4. In the staging project's Environment Variables, set `DATABASE_URL` and `DIRECT_URL` to the staging database,
   a different `NEXTAUTH_SECRET`, `NEXTAUTH_URL` to the staging address, and `APP_ENV` = `staging`. Leave out
   `CRON_SECRET` unless you want to test reminders.
5. Deploy. Create the first admin on it with `/api/setup/seed-admin` as you did originally.
6. From then on: upload changed files to the `staging` branch first, check them on the staging address, then
   upload the same files to `main`.

The staging copy shows a brown "Staging copy" bar at the top and never sends email.

---

# Update: Google sign-in for company accounts

Staff can sign in with their company Google account. Only @blanket.co.nz and @hicactus.com Workspace accounts get
in; personal Gmail and other organisations' accounts are turned away. Once everyone has signed in with Google, a
Super Admin can turn email-and-password sign-in off.

## Set it up

### 1. Create the Google sign-in keys (about 15 minutes, no admin access needed)

Use a company Google account that will stay with the company (not a personal Gmail), so the setup isn't tied to
one person.

1. Go to console.cloud.google.com and create a project, for example "Renewal System".
2. **APIs & Services, OAuth consent screen** (also called Google Auth Platform, Branding / Audience):
   - User type: **External**. (Internal only works inside one Workspace; Blanket and Cactus are two.)
   - App name "Renewal System", your support email, and the app's address as the home page.
   - Scopes: only the basic ones (email, profile, openid). These don't need Google's review.
   - Publish the app (**In production**). While it's "Testing", only listed test users can sign in.
3. **APIs & Services, Credentials, Create credentials, OAuth client ID**:
   - Application type: **Web application**.
   - Authorised redirect URI: `https://<your-app-address>/api/auth/callback/google`
     (add your Vercel preview or staging address too if you test there).
4. Copy the **Client ID** and **Client secret**.

### 2. Add them in Vercel (Settings, Environment Variables), then redeploy

| Name | Value |
|---|---|
| `GOOGLE_CLIENT_ID` | the Client ID |
| `GOOGLE_CLIENT_SECRET` | the Client secret |
| `ALLOWED_EMAIL_DOMAINS` | `blanket.co.nz,hicactus.com` (this is also the default) |

The "Continue with Google" button appears once both Google values are set. The database change (two columns on
User and a small settings table) runs automatically on deploy.

### 3. If Google says the app is blocked

A Workspace can be set to block apps it hasn't approved. If staff of one company see "This app is blocked" or
"Access blocked", that company's Google Workspace admin needs to allow it: Admin console, Security, API controls,
App access control, add the app by its Client ID and mark it Trusted. Nothing else on their side is needed.

## How it works

- **Who can get in:** the app accepts a Google account only when Google confirms it belongs to the blanket.co.nz
  or hicactus.com Workspace, the email is on that domain, and Google has verified it. This is checked by the app
  itself on every sign-in.
- **First sign-in:** an account is created and waits for a Super Admin's approval (Users page), just like
  registering. Role starts as Adviser; change it when approving.
- **People who already have an account:** signing in with Google links it to their existing account by email.
  Their role, renewals and history are unchanged. After that, only that Google account can sign in as them.
- **Registering with a password** (while passwords are on) now also requires a company email.
- The audit log's Sign-ins view shows the method (Google or password) and why anyone was turned away.

## Turning password sign-in off

Users page, Sign-in: shows how many active people have signed in with Google and who hasn't. When everyone has,
choose **Turn off password sign-in**. Then:
- the sign-in page shows only Continue with Google, and registering is done through Google;
- anyone still signed in with a password is signed out within a minute;
- Change password is hidden.

You can only turn it off after signing in with Google yourself, so you can't lock yourself out. It can be turned
back on from the same place.

**Emergency switch:** if Google sign-in ever stops working while passwords are off, add `PASSWORD_LOGIN_FORCE_ON`
= `true` in Vercel and redeploy. Passwords work again until you remove it.

---

# Update: deadlines, outcomes, Excel export, editing by assigned staff

## After you deploy

1. **Database change runs automatically.** The build adds new columns to `Renewal` (client contact, hand-edited
   fields, outcome, last reminder) and one index. All are optional or have defaults, so nothing is lost and nobody
   is signed out.
2. **Deadline reminders (optional, recommended).** Add an environment variable in Vercel, Settings, Environment
   Variables: `CRON_SECRET` = any long random text (at least 16 characters). Redeploy. The new `vercel.json` runs
   the reminder every morning at about 8am New Zealand time. Without `CRON_SECRET` the reminders simply don't run;
   everything else works.

## Deadlines and at risk

- Open renewals are grouped by how soon they're due: **Overdue, Today, 3 days, 7 days, 14 days, 30 days**. The
  windows don't overlap (3 days = 1 to 3 days away, 7 days = 4 to 7, 14 days = 8 to 14, 30 days = 15 to 30), so the
  numbers add up. Shown on the Overview and on My renewals; each number opens that list.
- **At risk** = still open and overdue, due within 3 days, or due within 14 days and not quoted yet. The Overview
  lists the most urgent with the reason ("Not quoted yet, due in 9 days"); the renewal page shows a warning.
- All renewals has a new **Any deadline** filter (At risk, Overdue, Today, 3 / 7 / 14 / 30 days). Dates in the
  tables show "in 5d" or "3d overdue" for anything due within 30 days.
- **Reminders:** when a renewal enters the 30, 14, 7 or 3 day window, or is due today, its adviser and underwriter
  get a notification in the bell. Each window is reminded once. Changing the renewal date starts them again.

## The real outcome

- Marking a renewal **Renewed** asks for the premium it renewed at (and the insurer, filled in with the current
  one). **Cancelled** or **Lapsed** asks why: price, moved broker, went direct, business closed, cover not needed,
  insurer declined, no response, or other (with a note). The server enforces this.
- The renewal page shows the outcome, with the change on the last invoice. The adviser or a Super Admin can
  correct it.
- The Overview has an **Outcomes** panel: share kept, renewed premium against last invoice, and why renewals were
  lost. The status filter has a new "Lost (cancelled or lapsed)" option.

## Excel export

- **Export to Excel** on All renewals and on My renewals downloads exactly the list on screen, with every filter
  (and the Target GWP multiplier, when set). Includes deadline, at-risk reason, outcome and client contact columns,
  money and date formats, and filters on the header row.
- Super Admins and Policy Service Associates can export All renewals; advisers and underwriters export their own.
  Every export is recorded in the audit log.

## Editing by the assigned adviser or underwriter

- The adviser or underwriter assigned to a renewal (and Super Admins) can now edit its details. Portfolio and type
  stay Super Admin only. Policy Service Associates and other staff can't edit.
- New **Client contact** fields: contact name, phone, email, address.
- The page says how many details are blank, and marks fields edited by hand.
- **Uploads no longer undo the team's work:** a field edited by hand is never overwritten by a later upload, and a
  blank cell in an upload never erases a value. Other fields still refresh from the file.
- History records each change with before and after values; the audit log records who edited what.

## Fixes

- CSV uploads now keep macrons and dashes (Pōhutukawa, "Works — Tasman"); they were garbled before.
- Editing a policy that has several lines with the same policy number no longer reports a false clash.

---

# Redesign, security and speed update

Every feature works as before. What changed, and what to do when you deploy.

## After you deploy

1. **Delete one file from GitHub**: `src/app/api/notifications/stream/route.ts` (the old always-on notification
   connection; the bell now checks every 45 seconds instead).
2. **Database change runs automatically.** The build adds one column, `User.sessionVersion`. Nobody is signed out.
3. **The build no longer accepts data loss.** It used to run `prisma db push --accept-data-loss` on every deploy,
   which could silently drop a column and its data. Now, if a schema change would lose data, the build stops and
   tells you, instead of deleting anything.
4. **First-admin setup** (`/api/setup/seed-admin`), only if you ever use it again: it no longer falls back to a
   default password. Set `SEED_ADMIN_EMAIL` and a `SEED_ADMIN_PASSWORD` of at least 12 characters; the new admin
   must choose their own password at first sign-in.

## Design

- New visual system: cool paper background, fine hairlines, one jade accent, IBM Plex Serif for titles and figures,
  IBM Plex Sans for text, aligned figures in every table. Full dark mode.
- A slim top bar replaces the sidebar, so the renewal tables get the full screen width. Phones get a menu sheet.
- **Month ruler**: renewals due per month with count and value, on the Overview and as a one-click month filter on
  All renewals.
- Detail page: a stage track (Assigned to Outcome), clear next-step buttons instead of a status dropdown
  (Super Admins can still correct any status), notes as a conversation, history as a timeline.
- Allocate: a sticky assignment bar; click anywhere on a row to select it.
- Upload: drag and drop, and a results summary with next steps.
- Audit log: one page with Account changes, Data changes and Sign-ins.
- Charts are now drawn directly (no charting library), with the status split shown as one bar plus a table.
- Loading screens are placeholders shaped like the page, and a thin progress line shows at the top while a page
  loads. Animations are short and CSS-only; they switch off with Settings, Reduce motion, or the device setting.

## Security

| Fix | Why |
|---|---|
| Sessions end within a minute of a password change, role change, suspension or deletion | Previously up to 5 minutes, and a password change didn't sign out other devices |
| Profile photo removed from the session cookie | A base64 image was sent with every request (also a speed fix) |
| Wrong email takes as long as a wrong password | The response time no longer reveals which emails have accounts |
| @mentions limited to people who can open the renewal | A mention used to notify (and reveal the client name to) anyone |
| Approve only works on accounts waiting for approval; suspend/approve refuse deleted accounts | Closes edge cases in user management |
| Deleting a user also clears their underwriter assignments | They were left assigned to a deleted account |
| Uploads: file type checked by name and content, 30 per hour limit | Only real spreadsheet exports are processed |
| Bulk actions capped at 1,000 renewals; notes capped at 20 mentions | Stops oversized requests |
| Change password: 10 attempts per 15 minutes | Stops password guessing from a signed-in session |
| Content Security Policy and Cross-Origin-Opener-Policy headers; no `X-Powered-By` | Blocks injected scripts and framing |
| Client IP read from Vercel's own header first | Rate limits can't be dodged with a forged header |
| Setup route: no default password, constant-time secret check | A missing env var no longer creates a guessable admin |
| Audit log now records uploads, added/deleted renewals, allocations, new users, detail changes and password changes | A fuller trail for compliance |
| Deleted users no longer listed on the Users page | They were still shown |

## Speed

- Notifications: a light check every 45 seconds while the tab is open (and straight away when you come back to it),
  instead of a connection per tab querying the database every 3 seconds. Much lower database and Vercel usage.
- Dashboards: totals and per-adviser figures are summed by the database instead of loading every renewal.
- Dashboard pages download about 54% less JavaScript (197 kB to 90 kB); the renewal page 119 kB to 95 kB.
- The session cookie is much smaller (no photo inside it).

`recharts` is no longer used and can be removed from `package.json` whenever you next update dependencies.
