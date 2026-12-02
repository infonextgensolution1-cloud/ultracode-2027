# NGMS Enterprise Platform

**NextGen Maintenance Solutions | Website, Customer Enquiries & Business Operations**

Repository: `infonextgensolution1-cloud/ngms-enterprise-platform`  
Application framework: Next.js 16 App Router  
Proposed hostname: `www.nextgensolarmaintenance.co.za` (production target; DNS cutover requires approval)
Production hostname: `www.nextgensolarmaintenance.co.za` (bind after staging acceptance and repository approval)

## Project identity

This is the standalone **NGMS Enterprise Platform**. It has its own source code, database configuration, storage directory, environment variables, deployment target and release process. It is not a version, branch, extension or rebuild of another NGMS website or assistant project.

The application is built from the NGMS requirements and the individual source components supplied for this project. No ZIP archives are used.

## Technology

- Next.js 16.4.6 / React 19.3.1 / TypeScript
- Tailwind CSS 4.3
- Auth.js / NextAuth credentials provider with signed JWT sessions
- MariaDB via Prisma ORM 7.10 and the MariaDB driver adapter
- Sharp for image resizing and WebP output
- Server-side local media and document storage

## Implemented functionality

- Solar Forge public site shell, responsive navigation and a locked NGMS brand palette.
- Homepage, service catalogue and dynamic service pages for 12 categories.
- About, contact, quote request, before-and-after project gallery, solar estimator, body corporate, areas, pricing, maintenance packages, FAQ, privacy and terms pages.
- Public enquiry endpoint with Zod validation, honeypot field and MariaDB persistence.
- Credentials-based administrator sign-in, eight-hour JWT sessions, role claims and protected operations areas.
- Quotation workspace with itemised ZAR drafts, server-side VAT/totals calculation, approval-state transitions and audit logging. Issued/accepted/declined statuses are manually recorded; no email delivery or electronic acceptance is implied.
- Jobs register that converts accepted quotations into property-linked site jobs, captures access and safety details, and manages scheduling and controlled status transitions with audit logging.
- Crew allocation for active field supervisors, technicians and subcontractors, including optional team-lead and hourly wage-rate fields.
- Job costs for manually entered labour/transport/other expenses and catalogued-material consumption, including stock decrement and audit logging.
- Supplier register, material SKU catalogue and received-purchase recording. Unallocated receipts replenish general stock; receipts allocated directly to a job post directly to job costs rather than increasing general stock.
- Structured completion reports with checklist, outstanding issues, follow-up and optional typed customer representative confirmation, stored in the job audit history.
- Private before-and-after project photo pairs linked to jobs, using WebP media storage and unpublished-by-default status.
- Editable customer WhatsApp/email update drafts. Staff review and send manually; public enquiry notifications use the separately configured Resend integration.
- Private WebP media library with draft approval and archiving, before-and-after project pairs, separate project publication and twelve category-specific service-card image slots. Management assigns one approved, category-matched image per service category; assigned images appear on the homepage cards, full service catalogue and individual service pages. Public image delivery only serves approved assets used in a published project pair or assigned service slot.
- Editable WhatsApp/email customer update drafts. Staff review and send manually; external delivery is not automated.
- Authenticated image upload, image format inspection, EXIF rotation, WebP derivatives and draft-only media status.
- Authenticated document download by database record, with resolved-path boundary checks.
- Invite-only customer portal accounts with single-use, expiring activation links and customer-scoped quotations, jobs and invoice views.
- Monthly cash, sales, invoice, job expense and supplier purchase reporting, with a clearly labelled historical cash run-rate outlook and accepted scheduled work shown separately.
- Sitemap, robots metadata and initial-admin seed script.

These workflows are implemented in code but still require real-environment integration testing and operational acceptance before production use.

## Remaining production work

- Supplier account reconciliation, purchase order changes/cancellations and receipt-document attachment.
- Time-sheet/payroll integration, automatic labour costing and overhead allocation.
- Approval/publishing UI for media and review moderation.
- Document upload and retention workflows.
- Calendar interactions, weather-provider integration, crew tracking and customer portal.
- Live WhatsApp and Resend delivery verification, plus payment/banking integrations.
- Review moderation UI and evidence-backed review-source verification. Media approval and project publication are implemented but still require authenticated staging acceptance.
- Document retention, archival/deletion policy and purchase-receipt attachment.
- Calendar interactions, weather-provider integration and crew tracking.
- Verified WhatsApp number, outbound email and payment/banking integrations.
- Automated database and file backups, plus a tested restore procedure.
- Real customer/project data and approved photographs.
- Final POPIA/legal wording, company contact details and credential/registration claims.
- End-to-end role/permission tests, abuse controls and HostAfrica staging validation.

## Local development

Requirements:
- Node.js 20.9 or newer (the repository's tested runtime is Node 20.20.2).
- MariaDB database.
- npm.

1. Clone this repository and create your own `.env` from `.env.example`.
2. Set `DATABASE_URL`, `NEXTAUTH_URL` and a strong `NEXTAUTH_SECRET`.
3. Install the committed dependency tree with `npm ci`.
4. Generate Prisma Client: `npm run db:generate`.
5. Apply committed migrations to the empty development database: `npm run db:migrate`.
6. Start development: `npm run dev`.
7. Create the first admin explicitly using `SEED_ADMIN_EMAIL`, `SEED_ADMIN_NAME` and a password of at least 14 characters, then run `npm run db:seed-admin`.

For future schema changes, use `npm run db:migrate:dev` only against a separate development database, review and commit the generated migration, then use `npm run db:migrate` to apply committed migrations. Do not use `prisma db push` against a production database.

## Environment and data safety

- Never commit `.env`, database credentials, API keys, access tokens, SSH private keys or customer exports.
- The upload API stores files beneath `NGMS_STORAGE_DIR`, outside the public web root. Do not set this to a publicly browsable directory.
- Back up MariaDB and the storage directory together, and test restoration before accepting live customer data.
- Media uploads are saved as drafts; upload does not publish an image. Service-card assignment requires an approved image with a matching service category and is recorded in the audit log.
- Reviews are not pre-seeded and must not be described as Google-verified without a verifiable source.
- No placeholder WhatsApp number, fabricated reviews, example customer records, sample supplier prices or fake revenue figures are included.

## HostAfrica deployment

The preferred application-hosting candidate is HostAfrica HCode because it supports Next.js, private GitHub deployments and managed PostgreSQL. Read [docs/HCODE.md](docs/HCODE.md) before creating a staging project. Persistent media/document storage remains a mandatory compatibility check. The alternative DirectAdmin runbook is in [docs/HOSTAFRICA.md](docs/HOSTAFRICA.md). This repository does not deploy itself or modify any other website or project.
Read [docs/HOSTAFRICA.md](docs/HOSTAFRICA.md) before creating the dedicated application or changing DNS. Hosting capability, MariaDB access and persistent storage must be confirmed for the actual HostAfrica plan. Production binding, credential rotation and DNS changes remain gated on approval of the exact repository revision and successful isolated staging acceptance. The existing `www` CNAME and apex record must be checked against authoritative DNS before any record edit.
