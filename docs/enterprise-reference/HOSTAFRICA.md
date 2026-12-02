# HostAfrica deployment runbook

This runbook is intentionally conservative. It does not assume that every HostAfrica plan provides root access, MariaDB, persistent local storage or a Node.js process manager.

## Dedicated NGMS application

Proposed hostname: `www.nextgensolarmaintenance.co.za`  
GitHub repository: `infonextgensolution1-cloud/ngms-enterprise-platform`  
Application directory: a new, dedicated folder for this platform, for example `domains/www.nextgensolarmaintenance.co.za/ngms-enterprise-platform`.
Production hostname: `www.nextgensolarmaintenance.co.za`
GitHub repository: `infonextgensolution1-cloud/ngms-enterprise-platform`  
Application directory: a new, dedicated folder for this platform, separate from every existing Node.js application root and its files.

Do not reuse an existing website document root or application directory without first inspecting it and confirming ownership. Never overwrite an existing app as part of this setup.

**Existing DirectAdmin Node.js applications observed 21 November 2026:**

- `nextgen.getmaintenance.co.za` — `/home/getmaint/domains/nextgen.getmaintenance.co.za/ngms-platform` — environment label `production`, status `started`, Node.js `v20.20.2`.
- `ngms-review.getmaintenance.co.za` — `/home/getmaint/domains/ngms-review.getmaintenance.co.za/ngms-platform` — environment label `production`, status `started`, Node.js `v20.20.2`.

The `ngms-review` hostname is not assumed to be a staging environment because DirectAdmin currently labels it `production`. Neither application root has been modified. Confirm its database, environment variables, owner and rollback procedure before assigning it any testing role.

## Pre-deployment checks

1. Confirm the selected HostAfrica plan supports Node.js 20.9 or newer. The repository pins Node.js 20.20.2 in `.nvmrc`, matching the two running DirectAdmin application entries observed on 21 November 2026. Verify the selected runtime for the dedicated application before deployment.
2. Create a dedicated MariaDB database and user in DirectAdmin, and obtain the host, port, database name, username, password, SSL requirements and backup policy. Do not reuse an existing NGMS website database.
3. Confirm the app process can bind to the port supplied by the hosting platform. The repository includes `server.js` for a Node application start command.
4. Confirm that a persistent writable directory can be assigned outside the public web root for uploads and documents.
5. Confirm the available disk quota, upload size limits, memory limits, process limits, scheduled task support and backup retention.
6. Create an isolated staging application first and retain the current staging app. The production domain zone currently has an apex A record and a `www` CNAME to the apex; recheck authoritative and public DNS before changing anything. Preserve mail and domain-verification records.

## Environment variables

Create the environment file in the new app environment. Use the values from the hosting provider and generate a unique secret.

Required:
- `DATABASE_URL`
- `NEXTAUTH_URL=https://www.nextgensolarmaintenance.co.za`
- `NEXTAUTH_SECRET`
- `NEXT_PUBLIC_SITE_URL=https://www.nextgensolarmaintenance.co.za`
- `DATABASE_URL` using `mysql://USER:PASSWORD@HOST:3306/DATABASE`
- `DATABASE_CONNECTION_LIMIT=5`
- `NEXTAUTH_URL=https://www.nextgensolarmaintenance.co.za` in production (use the isolated staging hostname for staging)
- `NEXTAUTH_SECRET`
- `NEXT_PUBLIC_SITE_URL=https://www.nextgensolarmaintenance.co.za` in production (use the isolated staging hostname for staging)
- `NGMS_STORAGE_DIR=/absolute/path/to/private/persistent/ngms-enterprise-platform/storage`

Optional:
- `NEXT_PUBLIC_WHATSAPP_NUMBER` (verified business number in international digits, without + or spaces)
- weather provider credentials only after a provider has been selected.

Never commit actual values to GitHub.

## Staging preview environment

For a staging instance hosted at `https://staging.getmaintenance.co.za`, use staging-specific values:

- `NEXTAUTH_URL=https://staging.getmaintenance.co.za`
- `NEXT_PUBLIC_SITE_URL=https://staging.getmaintenance.co.za`
- `NGMS_STORAGE_DIR` must point to a separate private staging storage directory.
- `DATABASE_URL` must point to a separate staging database, never the production database.
- `NEXT_PUBLIC_WHATSAPP_NUMBER=27631387945`
- `RESEND_API_KEY`, `RESEND_FROM_EMAIL` and `NGMS_ENQUIRY_TO_EMAIL` must be set in the server environment to test notification delivery.

Preview deployments are deliberately configured as no-index and do not publish a sitemap. Only the exact production URL `https://www.nextgensolarmaintenance.co.za` enables indexing and a public sitemap. Keep staging data, credentials and uploaded files separate from production.


## Build and migration sequence

After the isolated staging database and persistent storage are confirmed, and the repository revision is approved:

1. Deploy this repository into a new application root. Never point it at the current staging root.
2. Select the supported Node.js runtime in the hosting panel.
3. Install the exact committed dependency tree with `npm ci`.
4. Generate Prisma Client with `npm run db:generate`.
5. Confirm the target MariaDB database is newly created and empty. Apply the committed migrations in order. Do not run migrations against the existing staging website database.
6. Back up the target database before running `npm run db:migrate`.
7. Build with `npm run build`.
8. Configure the Node application startup file as `server.js` or the supported command `npm start`, depending on the HostAfrica control panel.
9. Verify the app on the isolated staging hostname using temporary test accounts and test records. Do not import real customer records until access controls and backup restoration are verified.
10. Confirm SSL, redirects, uploads, private document downloads, portal customer isolation, logs, backups and restore procedure.

## Production release gate

Do not bind the production hostname or change production DNS until the customer approves the exact repository revision, staging checks pass, a fresh database backup is available, and the restore procedure has been exercised. The current `www` record already targets the apex, so DNS edits should be limited to a verified need. Bind the hostname to the dedicated app and confirm TLS and canonical redirects before announcing launch.

Rotate any credentials or API secrets that were exposed in hosting configuration before production use. Set new unique values in the server environment, verify the app with them on staging, and never copy the old values into the repository or this runbook.

For future schema changes, create and test migrations against a separate MariaDB development database using `npm run db:migrate:dev`, review and commit the migration files, then deploy with `npm run db:migrate`. Never run development migrations against the live database. Do not apply the MariaDB baseline migration to a database that already contains application data without a separately reviewed baseline plan.

The first administrator is created explicitly with `SEED_ADMIN_EMAIL`, `SEED_ADMIN_NAME` and `SEED_ADMIN_PASSWORD`, then `npm run db:seed-admin`. Remove seed credentials immediately afterwards. Do not seed sample customers or default passwords.

## Storage and backups

Store uploads and documents outside the public web root. The media upload API stores original file names as metadata and generates WebP output beneath the private storage root. The public media delivery route and approval/publishing UI are now implemented in the working tree. They still require authenticated staging checks against the dedicated storage path and database before production use.

Back up both:
- MariaDB database (including migration history); and
- the complete private `NGMS_STORAGE_DIR` directory.

Test a restore to a separate location. A backup that has never been restored is only a hopeful collection of files.

## Not part of this runbook

This runbook does not install packages as root, alter Nginx, create system users, enable PM2, edit DNS records or cut over an existing public domain. Those steps depend on the actual HostAfrica product and require separate approval.