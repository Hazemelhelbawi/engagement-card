# Ahmed & Manel — Engagement Invitation

A private digital invitation for the engagement celebration of Ahmed and Manel, with RSVPs stored in a Google Sheet that only the organizer owns.

The public website never receives the spreadsheet ID, the Apps Script secret, or the host password. Guests submit a reply to this app. The server checks it, then sends it to a Google Apps Script web app. That script writes the organizer's spreadsheet.

```
Guest
  → invitation website
  → Next.js /api/rsvp  (validation, rate limit, duplicate click guard)
  → Apps Script web app  (secret, lock, validation, rollback)
  → private Google Sheet
       RSVP Submissions
       Instagram Accounts
       hidden _ledger

Host
  → /admin  (signed httpOnly cookie)
  → Next.js reads the same spreadsheet
```

Google Sheets is the source of truth. The dashboard counts, the RSVP table, the Instagram account list, and the CSV files are all read from the spreadsheet.

## Event details

| | |
| --- | --- |
| Couple | Ahmed & Manel |
| Occasion | Engagement celebration |
| Date | February 4, 2027 |
| Venue | Pipe & Vibe |
| Map | https://maps.app.goo.gl/zQ55TxpuFWjhrrFR6?g_st=ic |
| Minimum charge | 700 EGP per person |

No time is shown until you add one. Set `timeLabel` in `src/config/event.ts`, for example `timeLabel: "7:30 PM"`, or set `EVENT_TIME` in the server environment and restart the app.

## 1. Organizer spreadsheet

Use the existing guest-list spreadsheet (private — no link sharing):

- **URL:** https://docs.google.com/spreadsheets/d/1qMk26nzDb2L6K1slDIKoUokl0ryupxudxVxvryWhCvM/edit  
- **ID:** `1qMk26nzDb2L6K1slDIKoUokl0ryupxudxVxvryWhCvM`

The site never receives this ID. Only the Apps Script project bound to that sheet stores it.

## 2. Install the Apps Script (exact steps)

1. Open the spreadsheet above in the Google account that owns it.
2. **Extensions → Apps Script**.
3. If a default `Code.gs` exists, select all and delete it. Paste the full contents of `apps-script/Code.gs` from this repo.
4. **Project Settings** (gear) → **Script properties** → **Add script property**:

   | Property | Value |
   | --- | --- |
   | `SHARED_SECRET` | Long random string — same value as `APPS_SCRIPT_SECRET` on the Next.js server |

   Generate one:

   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"
   ```

   Optional before `setup`: set `SPREADSHEET_ID` to `1qMk26nzDb2L6K1slDIKoUokl0ryupxudxVxvryWhCvM` if you run `setup` without the spreadsheet open. When the script is bound to the sheet (normal case), `setup` writes this ID for you.

5. Save (**Ctrl+S**). In the toolbar function dropdown, choose **`setup`**, click **Run**, and approve spreadsheet permissions.
6. Return to the spreadsheet. You should see **RSVP Submissions** and **Instagram Accounts** with header rows. `_ledger` is created and hidden. `setup` only adds sheets/headers that are missing — it does **not** delete existing RSVP rows. An empty default **Sheet1** is removed when safe.

`setup` saves `SPREADSHEET_ID` in script properties so deployed web-app calls use `openById` even when there is no active spreadsheet.

### If **Extensions → Apps Script** shows “Sorry, unable to open the file”

This is a Google Drive / account / browser issue, not the invitation website. Use a **standalone** Apps Script project instead (same `Code.gs`, same spreadsheet).

**Check first**

1. Open the spreadsheet while signed in as the **owner** (not “Viewer”). The account icon in the top-right must be the one that created the file.
2. Try an **Incognito / private** window with only that Google account, or another browser. Disable ad blockers for `google.com` / `script.google.com`.
3. Confirm the sheet opens normally at the URL — not “Request access” or read-only.

**Standalone setup (recommended workaround)**

1. Go to [script.google.com](https://script.google.com) → **New project**.
2. Replace the default code with the full contents of `apps-script/Code.gs` from this repo. Save.
3. **Project Settings** (gear) → **Script properties** → add **both** properties **before** running `setup`:

   | Property | Value |
   | --- | --- |
   | `SHARED_SECRET` | Same long random string you will use as `APPS_SCRIPT_SECRET` on Vercel / `.env.local` |
   | `SPREADSHEET_ID` | `1qMk26nzDb2L6K1slDIKoUokl0ryupxudxVxvryWhCvM` |

4. In the function dropdown, choose **`setup`** → **Run**. Approve access to Google Sheets when asked. This creates **RSVP Submissions**, **Instagram Accounts**, and hidden **`_ledger`** on that spreadsheet only (no existing RSVP rows are deleted).
5. Continue with **§3 Deploy the web app** below from this same Apps Script project.

You do **not** need the script “bound” inside the sheet menu for production: the web app uses `SPREADSHEET_ID` + `openById`.

## 3. Deploy the web app

1. In Apps Script: **Deploy → New deployment**.
2. Click the gear next to “Select type” → **Web app**.
3. **Execute as:** **Me** (the spreadsheet owner).
4. **Who has access:** **Anyone**.
5. **Deploy** → authorize if prompted → copy the **Web app URL** (ends in `/exec`). Put this in `APPS_SCRIPT_URL`.

The URL is public, but requests without the matching secret are rejected. The spreadsheet stays private because the script runs as you.

After editing `Code.gs`: **Deploy → Manage deployments** → edit the web app → **New version** → **Deploy**. The `/exec` URL does not change.

## 4. Configure the website

```bash
npm install
copy .env.example .env.local
```

Fill in `.env.local`:

```
APPS_SCRIPT_URL=https://script.google.com/macros/s/your-deployment/exec
APPS_SCRIPT_SECRET=the same SHARED_SECRET
ADMIN_PASSWORD=a long password only the hosts know
SESSION_SECRET=another long random string, at least 32 characters
EVENT_TIME=
```

`ADMIN_PASSWORD`, `SESSION_SECRET`, `APPS_SCRIPT_URL`, and `APPS_SCRIPT_SECRET` are server-only. Do not prefix them with `NEXT_PUBLIC_`. Do not put them in client components.

Start the site:

```bash
npm run dev
```

The invitation is at `/`. The host desk is at `/admin`.

Production:

```bash
npm run build
npm start
```

Set the same environment variables on the host before building. One Node server is enough for an engagement guest list. The in-memory rate limit applies to that process. The spreadsheet lock is what actually prevents duplicate rows if more than one server is running.

## Deploy on Vercel

1. Import this repo at [vercel.com](https://vercel.com) (or link GitHub and create a project).
2. **Settings → Environment Variables** — add every variable from `.env.example` for **Production** (and Preview if you use it):

   | Variable | Notes |
   | --- | --- |
   | `APPS_SCRIPT_URL` | `/exec` URL from Apps Script |
   | `APPS_SCRIPT_SECRET` | Same as `SHARED_SECRET` in Apps Script |
   | `ADMIN_PASSWORD` | Host desk password |
   | `SESSION_SECRET` | 32+ random characters |
   | `EVENT_TIME` | Optional |

   Do **not** add `NEXT_PUBLIC_` copies of secrets. The spreadsheet ID stays in Google only.

3. **Redeploy** after saving env vars so server routes see them.
4. Admin protection uses `src/proxy.ts` (Next.js Proxy): `/admin` and `/api/admin/*` (except login/logout) require a signed httpOnly cookie. In production, `src/lib/session.ts` sets `secure: true` on that cookie.
5. All Google Sheets access goes through server **API routes** (`/api/rsvp`, `/api/admin/*`); the browser never calls Apps Script directly.

Missing or invalid env vars are logged on the server and surface as `not_configured` to clients where appropriate (`src/lib/env.ts`).

## What guests submit

Each guest opens the same invitation link.

- **Instagram username** — the account that received the invitation. This person counts as one attendee.
- **Are you bringing someone with you?** — Yes or No.
- If yes, **one** additional Instagram username is required. Attendance for that reply is 2.
- If no, attendance is 1 and no guest username is stored.

Usernames are trimmed, the `@` is removed, and comparison is case-insensitive. A primary username can be registered once. A username that is already a primary or an additional guest cannot be used again. The form ignores extra clicks: the button locks, the browser reuses one idempotency key, and the script returns the original row instead of writing a second one.

If the second sheet write fails, the script restores both sheets to the snapshot taken at the start of the request.

## Host desk

`/admin` asks for `ADMIN_PASSWORD` and sets an httpOnly cookie signed with `SESSION_SECRET`. The cookie lasts 12 hours. Sign out clears it.

The desk shows:

- confirmed headcount
- invited accounts, confirmed attendees, guests bringing someone, and guests attending alone
- every RSVP, with search, an alone / plus-one filter, and date sorting
- every Instagram account on its own row: Primary or Additional Guest, plus the associated primary account
- CSV downloads for both views
- removal of a reply, which deletes that submission from both sheets

Counts are calculated from the rows in the spreadsheet.

## Checks

```bash
npm test
npm run typecheck
npm run lint
npm run build
```

## If something fails

| What you see | What to check |
| --- | --- |
| "The guest list is not connected yet" | `APPS_SCRIPT_URL` and `APPS_SCRIPT_SECRET` are set on the server, and the secret matches `SHARED_SECRET`. |
| Host login says access is not configured | `ADMIN_PASSWORD` is set and `SESSION_SECRET` is at least 32 characters. Restart the server. |
| Apps Script executions show `unauthorized` | The two secrets do not match. |
| Apps Script shows `sheet_headers_invalid` | The header row was renamed. Restore the headers from `Code.gs` or run against a fresh spreadsheet. |
| A reply was clicked twice | The guest should see one confirmation. The sheet should contain one RSVP row and one or two account rows. |
| The desk says the sheets do not match | A row was edited by hand. Remove the reply from the desk, or make both sheets agree, then refresh. |
| The time is missing | That is intentional until `timeLabel` or `EVENT_TIME` is set. |
