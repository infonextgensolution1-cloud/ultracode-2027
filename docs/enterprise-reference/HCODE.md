# HostAfrica HCode staging deployment plan

## Recommendation

HCode is the preferred HostAfrica app-hosting candidate for this application because its published platform supports Next.js, private GitHub repositories, managed PostgreSQL 16, custom domains and HTTPS.

The published South African Developer plan is listed at **R200/month**, with 4 GB pooled memory and 20 GB storage. Confirm the current price and entitlements in the HostAfrica panel before ordering. The Developer tier is the first sensible candidate for testing an application and a database together; the Solo tier's 1 GB total memory is too constrained for a Next.js app plus PostgreSQL.

Official references:
- [HCode product and South African pricing](https://hostafrica.co.za/hcode/)
- [HCode documentation](https://hcode.hostafrica.com/docs)
- [Deploy from GitHub](https://hcode.hostafrica.com/docs/deploy/github)
- [Runtime versions](https://hcode.hostafrica.com/docs/deploy/runtime-versions)
- [PostgreSQL](https://hcode.hostafrica.com/docs/databases/postgresql)
- [Custom domains](https://hcode.hostafrica.com/docs/domains/custom-domains)
- [App and database sizes](https://hcode.hostafrica.com/docs/billing/sizes)

## HostAfrica Cloud Server alternative

The HostAfrica account's read-only service lookup returned **no active VPS services** and no existing orders. The current catalogue includes a South Africa Linux Cloud Server product with these monthly options:

| Plan | vCPU | RAM | SSD | Monthly |
|---|---:|---:|---:|---:|
| C1 | 1 | 1 GB | 20 GB | R130 |
| C2 | 1 | 2 GB | 50 GB | R215 |
| **C3** | **2** | **2 GB** | **80 GB** | **R300** |
| C4 | 2 | 4 GB | 100 GB | R430 |

Prices are from the authenticated HostAfrica product catalogue and should be reconfirmed at checkout. Backup quota, snapshots and optional network upgrades can add cost.

A Linux VPS provides a conventional persistent filesystem for the app, PostgreSQL and private uploads, and avoids the uncertainty around HCode container filesystem persistence. It also means the customer is responsible for OS updates, firewall, SSH hardening, PostgreSQL maintenance, process supervision, reverse proxy, TLS renewal, monitoring and off-server backups.

**Budget-fit candidate:** C3 at R300/month. Its 2 GB RAM is tight for Next.js plus PostgreSQL on the same machine. It should only be used after memory profiling, build artefacts should be produced in CI rather than on the VPS, and PostgreSQL/Node memory limits must be configured. For more comfortable headroom, C4 at R430/month is the better technical choice but exceeds the stated R0–R300 monthly target.

No VPS has been ordered. Do not place an order until the user explicitly approves the plan and recurring cost.

## Mandatory media-storage gate

The current application stores uploaded images and private documents on a local filesystem beneath `NGMS_STORAGE_DIR`.

The public HCode documentation confirms managed PostgreSQL and a pooled app/database storage allowance, but does not establish a persistent application file volume that is retained across deployment replacement, rollback and restart. Do not assume that files written to the app container are durable.

Before storing any real customer file or photograph, obtain written confirmation from HostAfrica of one of these supported approaches:

1. A persistent private volume/filesystem mounted into the HCode app and retained across redeployments, restarts and rollbacks; or
2. A supported HostAfrica-only private file-storage endpoint, for example a restricted SFTP destination on the existing DirectAdmin hosting, with outbound connectivity from HCode confirmed and a tested backup/restore process.

If neither is supported, implement and test an alternative durable storage adapter before using media/document uploads. Database backups alone do not back up the current local upload directory.

Until this gate is passed, use staging data only and do not upload real customer records, identity documents or project photographs.

## Staging branch and deployment safety

The repository is private. HCode requires its GitHub App to be installed and granted access to a private repository.

Create the HCode project from:
- Repository: `infonextgensolution1-cloud/ngms-enterprise-platform`
- Branch: `chore/staging-readiness`
- Project type: Web app
- Framework preset: Next.js
- Node runtime: repository `.nvmrc` (20.20.2)
- Install command: `npm ci --no-audit --no-fund`
- Build command: `npm run build`
- Start command: `npm run db:migrate && npm start`
- Output directory: `.next`

The existing `server.js` reads `PORT` and binds to `0.0.0.0`, matching HCode's web-app runtime contract.

**Important:** HCode deploys automatically on every push to the branch selected for a project when the GitHub App is connected. Keep the HCode staging project on `chore/staging-readiness`. Do not select `main` for this staging project. A merge to `main` must not become a production release without a separate deployment decision.

Use the generated `.hcode.site` address for initial testing. Do not attach `nextgen.getmaintenance.co.za` during initial setup.

## PostgreSQL setup

1. Create a new PostgreSQL database inside the HCode project.
2. Use the database's internal connection string for `DATABASE_URL`. HCode documents PostgreSQL 16 on a private project network. The internal connection string uses `sslmode=disable`; retain the connection string as provided by HCode.
3. Set the following project environment variables:
   - `DATABASE_URL` (secret, copied from the HCode database's internal connection box)
   - `NEXTAUTH_URL` (the generated HCode staging URL)
   - `NEXTAUTH_SECRET` (a unique, long random secret)
   - `NEXT_PUBLIC_SITE_URL` (the generated HCode staging URL)
   - `NEXT_PUBLIC_WHATSAPP_NUMBER` (only when the verified business number is approved)
   - `NGMS_STORAGE_DIR` only after the persistent media-storage gate is resolved.
4. HCode makes project environment variables available to automatic builds and the running app. This is required because `prisma.config.ts` reads `DATABASE_URL` during Prisma commands.
5. The start command applies committed migrations with `prisma migrate deploy` before starting the web process. It must only be used with the new, empty staging database on this branch.
6. Do not use `prisma migrate dev` or `prisma db push` against a production database.

The initial migration is a full schema creation intended for a new, empty database. It is not a baseline for a database with existing application data.

## Resource allocation

The Developer plan lists 4 GB total pooled memory and 20 GB storage. HCode counts each running app and database against shared memory. New apps and PostgreSQL databases start at 512 MB. Start with conservative test allocations, then measure actual Next.js build/runtime and PostgreSQL usage before increasing either.

A new PostgreSQL database starts with 5 GB storage. Database size and all app/database storage share the plan's total storage allowance. HCode documents daily database backups, with retention depending on the plan; confirm backup schedule and retention in the account before accepting live data.

## Domain cutover: later and separately approved

The account DNS check confirmed that `nextgen.getmaintenance.co.za` currently has an A record pointing at the existing HostAfrica DirectAdmin server and responds over HTTPS. Leave that record untouched during HCode staging.

HCode custom domains use a CNAME record to `connect.hcode.site` (the exact target is provided on the HCode domain card). HCode's instructions require removal of any conflicting A, AAAA or CNAME record for the same hostname. Moving `nextgen.getmaintenance.co.za` to HCode would therefore change its existing routing and must only happen after the staging app, database and media storage are validated and a cutover is explicitly approved.

## Not yet performed

- No HCode subscription or project has been created.
- No repository connection has been granted to HCode.
- No HCode deployment has been triggered.
- No PostgreSQL database has been created in HCode.
- No DNS record, custom domain or existing DirectAdmin site has been changed.
- No live application data or media has been migrated.
