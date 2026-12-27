# NextGen Solar website and admin — HostAfrica

Next.js app for NextGen Solar. Runs as a Node.js 22 application on HostAfrica DirectAdmin with MySQL/MariaDB. Media files are stored on the server outside `public_html`. Staff sign-in is built in.

## Deploy to HostAfrica (staging: nextgen.getmaintenance.co.za)

1. DirectAdmin > MySQL: create a new database and user.
2. DirectAdmin > Setup Node.js App: Node 22, application root outside `public_html`, startup file `server.cjs`.
3. Add the variables in `.env.example` to the app (never commit real values). Include `NGMS_BANK_ACCOUNT` for printed quotes and invoices and `NGMS_BUSINESS_ADDRESS` for payslips.
4. Upload this repository to the application root, then run `npm ci`, `npm run db:migrate`, `npm run build` and restart. `db:migrate` must have the `DB_*` variables set in the shell.
5. Install the SSL certificate for the subdomain.
6. Open `/setup`, enter `NGMS_SETUP_TOKEN`, create the single owner account, then sign in at `/login`. The public website footer links to Owner login; only the owner account can open Business Control or its admin APIs.
7. For enquiry email alerts, create a mailbox in DirectAdmin and set `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM` and `NOTIFY_EMAIL`. Send a test enquiry.
8. Add a nightly cron job for `scripts/backup.sh` (needs `DB_*`, `MEDIA_ROOT`, `BACKUP_DIR`) and test one restore.

## Updating an existing install (quote and invoice flow)

1. Back up first: run `scripts/backup.sh` and keep the files.
2. Upload the code, then run `npm ci`, `npm run db:migrate` (needs the `DB_*` variables), `npm run build` and restart. Run the migration before restarting.
3. Nightly backup cron (put the variables in a file only your account can read):
   `15 2 * * * set -a; . $HOME/ngms-backup.env; bash /path/to/app/scripts/backup.sh >> $HOME/ngms-backup.log 2>&1`

## Enquiries

- Stages: New, Contacted, Site visit, Quoted, Won, Lost (with a reason) and On hold. `npm run db:migrate` renames the old Converted to Won and Closed to Lost, and gives enquiries past New a starting timeline entry (once).
- **Waiting on you** means the customer wrote last. Sending a quote, changing the stage, or a call, WhatsApp or email you confirm clears it. Tapping Call, WhatsApp or Email is logged but does not clear it.
- To review the admin on staging, run `scripts/stage-branch.sh BRANCH` on the server. It copies only the files in `scripts/staging-files.txt`; add any new admin file to that list.

## Admin upgrades
See `docs/UPGRADES.md`.

## Local checks

    npm ci
    npm run typecheck
    npm test
    npm run build

## Not yet migrated from the previous app

The previous application is still on `main`. Not in this app yet: AI quote intake and reply drafts, finance document capture, MCP connectors, subcontractor portal, customer email notifications, scheduled follow-ups and reminders, maintenance plan sign-up, ROI and paving calculators, campaign pages, per-suburb service pages. Old addresses redirect temporarily (`next.config.mjs`).

## Before production

- No existing records are migrated. Export them first and verify counts after import.
- Search indexing is off. At cutover set `SITE_URL` to the live address and `SITE_INDEXABLE=true`, then rebuild.
- Replace the draft privacy and terms text.
- Merging to `main` does not deploy. The HostAfrica live deploy workflow is manual only (Actions > Deploy to HostAfrica Live Sites), so run it only when the live sites should be refreshed.

## Website pictures
The public pages use the live site's design. Upload pictures in the admin Media Library, publish them, and add a tag for the position:
`hero_slide_01` to `hero_slide_12`, `hero_solar`, `hero_feature`, `mission_left`, `mission_right`, `solar_service_feature`,
`maintenance_*`, `body_corporate_*`, `service_card_<service>`, `portfolio_photo_01` to `portfolio_photo_12`, `gallery`.
All keys are listed in `lib/ngms-media-slots.ts`. Without a tagged picture the page shows stock imagery (the Projects page shows none).
