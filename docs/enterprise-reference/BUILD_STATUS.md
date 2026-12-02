# NGMS Enterprise Platform: build status

## Repository foundation

The standalone repository contains:
- Next.js App Router public site shell and twelve service categories;
- enquiry and quotation foundations;
- role-aware admin and business operations areas;
- MariaDB data model for customers, properties, enquiries, quotes, jobs, crew, suppliers, purchasing, costs, invoices, payments, media, documents, reviews and audit history;
- private image/document storage foundations;
- invite-only customer portal activation and customer-scoped read-only views;
- management reporting with recorded monthly totals and a disclosed historical cash run-rate outlook;
- HostAfrica deployment runbook.

## Database release preparation

On branch `chore/staging-readiness`:
- Committed `package-lock.json` (lockfile version 3).
- Verified a clean dependency installation with `npm ci`.
- Prisma schema validation passed.
- Prisma Client generation passed.
- Generated an initial MariaDB migration from an empty schema to the checked-in Prisma data model.
- Added a Prisma database smoke test that inserts, reads and deletes a temporary BusinessSetting record within a transaction.
- Updated the main CI workflow to run against a disposable MariaDB 11.4 service, apply migrations and run the database transaction smoke test before type-check, lint and production build.

The generated initial migration is intended for a newly created empty application database. It is not a production database baseline and must not be applied to a database containing existing application data without a separately reviewed plan.

## Remaining production work

- Supplier account reconciliation, purchase order amendments/cancellations and receipt-document attachment.
- Time-sheet/payroll integration, automatic labour costing and overhead allocation.
- Review moderation UI and evidence-backed review-source verification. The media approval and project publication workflow is implemented in the working tree and still requires authenticated staging acceptance.
- Document retention, archival/deletion policy and purchase-receipt attachment.
- Calendar interactions, weather-provider integration and crew tracking.
- Verified WhatsApp number, outbound email and payment/banking integrations.
- Automated database and file backups, plus a tested restore procedure.
- Real customer/project data and approved photographs.
- Final POPIA/legal wording, company contact details and verified credential/registration claims.
- End-to-end role/permission testing, abuse controls and HostAfrica staging validation.
- Customer portal invite delivery is a manual, staff-reviewed link share; automated email delivery is not configured.
- The cash outlook is a historical run-rate indicator, not a guarantee or a profit forecast. Reconcile job expenses and supplier purchases before using them as a margin report.

## Current workflow boundaries

- Crew allocation stores active user assignments and optional wage rates; it is not a time-sheet or payroll system.
- Manual job costs and material consumption are recorded against jobs. Consuming a catalogued material decrements stock and records a cost at the current supplier material cost price.
- A received supplier purchase that is not linked to a job replenishes general stock. A purchase linked to a job is recorded as a direct job expense and does not also increase general stock.
- Completion reports are structured audit-history entries. A typed customer representative name and confirmation checkbox are not an electronic signature.
- Media uploads are WebP-optimised and saved as drafts. Management can approve or archive assets, create before-and-after pairs, publish or unpublish projects, and assign one approved, category-matched image to each service-card slot. Public image delivery only serves approved media that is either assigned to a service-card slot or belongs to a published before-and-after pair; admin previews remain session-protected. These workflows have compile-time, build and MariaDB CI verification but still need authenticated HostAfrica browser acceptance.
- Customer WhatsApp/email updates are prepared as editable drafts for staff to open, review and send manually. There is no automatic outbound delivery or delivery receipt.

## Deployment status

No HostAfrica deployment, DNS change, production migration or live cutover has been performed. Staging validation is pending authenticated DirectAdmin access and an isolated application/database target.

## Current working revision verification

- `git diff --check` passed.
- A clean validation copy was installed with `npm ci --ignore-scripts --no-audit --no-fund`; the source checkout's ignored dependency cache was left untouched.
- Prisma Client generation and `npx prisma validate` passed.
- `npm run typecheck` passed.
- `npm run lint` passed with seven warnings in existing, unrelated files (unused storage keys, custom font placement and raw image elements).
- `npm run build` passed, including static page generation for 43 routes. The build used a placeholder local `DATABASE_URL`; no live database was contacted.
- Database transaction smoke, MariaDB migration application and browser-based workflow checks remain unverified.
- The customer portal migration must be applied to a new, isolated staging database before portal workflows are tested. Do not apply it to the existing staging site's database.

## Media workflow implementation and local validation update — 21 November 2026

### Implemented in the working tree

- Added the admin media manager at `/admin/media`, including image upload, WebP preview, draft/approved/archived status, image approval and restoration to draft.
- Added before-and-after project creation using two distinct approved images, a service category, title and optional suburb.
- Added separate project publish/unpublish controls. Both images must remain approved before a pair can be published.
- Added audit-log entries for image status changes, project-pair creation and project publication changes.
- Added a public before-and-after gallery backed by published project pairs.
- Added a public image-delivery endpoint that only serves approved media used by a published pair. Its cache lifetime is limited to 60 seconds with revalidation.
- Updated the TypeScript configuration to the JSX mode required by the current Next.js build and included Next.js development route types.

### Validation evidence

Validation was run in an isolated Windows copy at `C:\NGMS-build-validation`, using the same source files, `package.json`, `package-lock.json` and MariaDB Prisma schema as this repository.

- Prisma Client generation: passed for Prisma 7.10.1 and the MySQL/MariaDB schema.
- Prisma schema validation: passed.
- TypeScript `tsc --noEmit`: passed with all new media API routes included.
- Full ESLint run: passed with 0 errors and 7 warnings in existing unrelated files.
- Targeted ESLint run over the seven changed media UI/API files: passed with 0 warnings.
- Next.js production build: passed. Static generation completed for 43/43 pages. The route manifest included `/admin/media`, `/api/admin/media/[id]`, `/api/admin/media/pairs/[id]` and `/api/public/media/[id]`.
- `git diff --check`: passed. Git reported line-ending conversion notices for two text files, not whitespace errors.
- The validation build used a placeholder local `DATABASE_URL`; it did not connect to a live database.

### Still required before release

- Test sign-in, actual upload, preview, approval, pair creation, publish/unpublish and public image revocation with authenticated users against a dedicated, empty staging MariaDB database.
- Test customer/technician/field-supervisor/manager permissions and confirm that unapproved media and unlinked assets cannot be retrieved publicly.
- Run the MariaDB migration and transaction smoke tests only against a new isolated database. Do not apply the initial migration to an existing NGMS database.
- Verify the storage directory is outside the web root, persistent across restarts and included in the backup/restore plan.
- Validate the application under the HostAfrica runtime pinned by `.nvmrc` (Node.js 20.20.2). The local validation computer used Node.js 24.22.3.
- No HostAfrica application, DNS record, database, production file or live deployment was changed during this work.

## Service-card image slots and CI validation update — 21 November 2026

### Implemented in the review branch

- Added a MariaDB migration, `0003_service_image_slots`, and a `ServiceImage` relation for one slot per service category.
- Added a management-only API for reading, assigning and clearing service image slots.
- Assignment is limited to approved images tagged with the same service category. An image cannot be assigned to multiple service slots.
- Added audit-log entries for service image assignment and removal.
- Prevented an image from being archived or returned to draft while it is still assigned to a service-card slot.
- Added twelve category-specific assignment controls to the media manager.
- Connected assigned images to the homepage service cards, full service catalogue and individual service detail pages.
- Extended public image delivery so it can serve an approved asset assigned to a service slot as well as approved assets in published project pairs.
- Pages that load service-image assignments now render dynamically from the MariaDB database.

### Local validation

Run in the isolated validation copy at `C:\\NGMS-build-validation`, using the current source files and the existing local dependency installation:

- Prisma Client generation: passed (7.10.1).
- Prisma schema validation: passed.
- TypeScript typecheck: passed.
- Full ESLint: passed with 0 errors and 7 warnings in existing unrelated files.
- Next.js production build: passed. Next.js compiled successfully, completed its TypeScript stage and generated 42/42 static pages. The homepage, service catalogue and service detail routes are dynamic because their image assignments are read from MariaDB at request time.
- The local build used Node.js 24.22.3 and a placeholder `DATABASE_URL`; it did not connect to a live database.

### GitHub CI

- Draft PR: https://github.com/infonextgensolution1-cloud/ngms-enterprise-platform/pull/7
- GitHub Actions run 86: https://github.com/infonextgensolution1-cloud/ngms-enterprise-platform/actions/runs/44855156154
- Result: passed. The workflow installed dependencies, generated Prisma Client, applied MariaDB 11.4 migrations, passed the database read/write smoke test, typecheck, lint and production build.
- CI applies migrations only to its disposable MariaDB service. This does not prove the migration has been applied to a HostAfrica database.

### Remaining release checks

- Verify real uploads, slot selection, public display and removal through an authenticated staging browser session.
- Verify the new migration on a new, isolated HostAfrica staging database and confirm backup/restore.
- Test service image assignment and media revocation permissions with management and non-management accounts.
- Validate under the HostAfrica runtime pinned in `.nvmrc` (Node.js 20.20.2); local tests used Node.js 24.22.3.
- No HostAfrica application, database, storage directory, DNS record or production deployment was changed.