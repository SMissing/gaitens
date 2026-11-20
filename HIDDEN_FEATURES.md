# Hidden features

Features that are built and working but have no way in from the app's menus yet. Their pages,
APIs and database tables are all still there. Each one is switched on or off in
[`lib/v2/features.ts`](lib/v2/features.ts).

## QR security checkpoints

**Status:** hidden since 20 November 2026 (`FEATURES.checkpoints = false`).

**What it does:** managers set up checkpoints (for example "Fire exits, Bassment, every hour
from 9pm"). Each one gets a QR code to print and stick up. Staff scan it with the app to log
that the check was done. Managers see which checks are on time, due or late, and are sent a
push notification when one is more than 10 minutes late (the Figma note "QR code for checks
logs if a check is late by 10 minutes managers get notification").

**Why it's hidden:** the late-check alerts come from a cron job that runs every 5 minutes.
Vercel's Hobby plan only allows cron jobs that run once a day, and the every-5-minutes job
failed the deployment, so it was removed from `vercel.json`. Without it the alerts never fire.

**Where it lives (still reachable by URL):**

| Page or API | Who | What |
| --- | --- | --- |
| `/manager/checkpoints` | Managers | List of checkpoints and their state; add new ones |
| `/manager/checkpoints/[id]` | Managers | One checkpoint: QR code to print, recent scans, edit, archive |
| `/scan` | Anyone signed in | Camera scanner for the QR codes |
| `/checkpoint/[token]` | Anyone signed in | What a QR code opens; logs the check |
| `/api/checkpoints`, `/api/checkpoints/[id]`, `/api/checkpoints/scan` | | Create, edit and scan |
| `/api/cron/checkpoints` | Vercel cron | Sends the late-check alerts (needs `CRON_SECRET`) |

Code: `components/v2/checkpoints/`, `lib/v2/checkpoints.ts`, `lib/v2/checkpoints-data.ts`,
`lib/v2/checkpoint-schema.ts`. Database: `checkpoints`, `checkpoint_scans` and
`checkpoint_alerts` (scripts/76-create-checkpoints.sql, already applied).

**To turn it back on:**

1. Move the Vercel project to the **Pro** plan.
2. Set a `CRON_SECRET` environment variable in Vercel (any long random string). Vercel sends it
   with each cron call, and the route rejects calls without it.
3. Add the cron back to `vercel.json`:
   ```json
   { "path": "/api/cron/checkpoints", "schedule": "*/5 * * * *" }
   ```
4. Set `checkpoints: true` in `lib/v2/features.ts`. That brings back **Quick actions › Scan a
   Checkpoint** and the **Checkpoints** tile on the Manage hub.
5. Deploy, then make a test checkpoint and scan it to check the alert arrives.

To use it without alerts in the meantime, only step 4 is needed: scanning and the manager view
work without the cron.
