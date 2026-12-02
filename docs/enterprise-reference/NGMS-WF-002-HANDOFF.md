# NGMS-WF-002: Web Experience Architect handoff

Created: 2026-11-15  
Receiving agent: NGMS-AG-004  
Repository: `infonextgensolution1-cloud/ngms-enterprise-platform`  
Implementation branch: `feat/ngms-wf-002-contact-design-fixes`  
Production hostname requested: `www.nextgensolarmaintenance.co.za`  
Existing staging reference: `https://staging.getmaintenance.co.za/`

## 1. Project boundary

This is a standalone NGMS application with its own repository, code, PostgreSQL database, Prisma migrations, environment variables, private media storage and release lifecycle. It must not share runtime code, databases, credentials, storage folders or deployment processes with other NGMS sites or tools.

The existing staging URL is an audit reference only. The new application must be previewed separately before any DNS or production cutover. No production DNS, live website, or customer database changes are authorised by this handoff.

## 2. Architecture decisions

| Layer | Decision | Notes |
|---|---|---|
| Web application | Next.js App Router, React, TypeScript | Current repository baseline is Next.js 16.4.6 / React 19.3.1, not the Next.js 14 version named in the initial ADR. Do not downgrade without a compatibility review. |
| Styling | Tailwind CSS 4 + Solar Forge tokens | Locked black, orange, white, charcoal/grey and restrained lime accent. Alternate theme switcher removed from public header. |
| Database | PostgreSQL | Independent database and credentials. |
| ORM | Prisma 7 | Committed migrations; production migration only after backup and approval. |
| Authentication | NextAuth credentials + signed JWT cookie | Role claims and protected admin modules; additional MFA/rate-limiting work remains. |
| Media | Sharp + private persistent local storage | Uploads outside public web root; WebP derivatives; draft-first publishing. |
| Email | Resend REST API | Server-only API key; internal notification after DB persistence. |
| WhatsApp | wa.me click-to-chat | Verified business number 063 138 7945; visitors review and send messages themselves. |
| Hosting target | HostAfrica | Actual plan must support the required Node runtime, PostgreSQL connectivity and persistent storage. |
| Currency/tax | ZAR, VAT default 15% | VAT rate must remain configurable and be confirmed for applicable tax treatment. |

## 3. Public page inventory

| Route | Purpose / key states |
|---|---|
| `/` | Hero, services, process, solar calculator, quote CTA |
| `/services` | Service catalogue |
| `/services/[slug]` | Dynamic service detail pages |
| `/about-us` | Company information |
| `/contact` | Enquiry and WhatsApp contact |
| `/request-a-quote` | Validated enquiry form, loading, validation error, success/reference, WhatsApp continuation |
| `/before-and-after` | Project comparison gallery foundation |
| `/solar-roi-calculator` | Indicative solar soiling/cleaning estimator |
| `/body-corporate` | Body corporate / facilities service |
| `/areas-we-serve` | Service coverage |
| `/pricing` | Pricing information |
| `/maintenance-packages` | Planned maintenance packages |
| `/faq` | Frequently asked questions |
| `/privacy` | Privacy notice |
| `/terms` | Terms |

Service categories: solar panel cleaning, painting, waterproofing, plumbing, electrical, paving, pool fibre lining, high-pressure cleaning, steelwork/welding, handyman/property maintenance, rubble removal, and body corporate/facilities maintenance.

## 4. Admin and operations inventory

- `/admin/login`: administrator sign-in.
- `/admin`: protected operations landing/dashboard.
- `/admin/[module]`: module route boundary for enquiry/CRM, quotations, jobs, crew, costs, suppliers, purchasing, media and documents.
- API groups: `/api/auth/*`, `/api/public/enquiry`, `/api/admin/quotes/*`, `/api/admin/jobs/*`, `/api/admin/suppliers/*`, `/api/admin/purchase-orders`, `/api/admin/media/*`, and `/api/admin/documents/*`.

Implemented foundations do not equal a completed ERP. Outstanding finance, payment, time-sheet, approval, document retention, calendar and customer portal workflows remain backlog items.

## 5. Key user journeys

### Customer enquiry
1. Visitor selects a service and enters contact details, suburb, urgency and scope.
2. Browser validates required fields and submits JSON to `/api/public/enquiry`.
3. API validates with Zod and honeypot, then persists the customer/enquiry transaction in PostgreSQL.
4. After persistence, server attempts an internal Resend notification.
5. Email delivery status is reported separately; a Resend outage must not lose the enquiry or tell the visitor their saved enquiry failed.
6. Visitor sees the enquiry reference and may open a prefilled WhatsApp message. The visitor must press Send in WhatsApp.

### Quotation and job
1. Staff reviews the enquiry and drafts an itemised ZAR quotation.
2. VAT and totals are calculated server-side.
3. Approval/status transitions are recorded.
4. Accepted quote may be converted to a job with property, schedule, scope and assigned crew.
5. Costs, materials and completion records are added with audit history.
6. Customer updates are drafted for human review; automated outbound messaging is not implied.

### Media
1. Authorised staff uploads a permitted image.
2. Server inspects and re-encodes image via Sharp to WebP.
3. Files are stored outside public web root.
4. Asset remains draft until a review/publishing workflow approves it.
5. Before/after pairs are linked to jobs; public publishing and gallery moderation remain incomplete.

## 6. Integration configuration

WhatsApp:
- Business number: `063 138 7945`
- International digits: `27631387945`
- Helper: `lib/whatsapp.ts`
- Environment override: `NEXT_PUBLIC_WHATSAPP_NUMBER`

Resend:
- API key: `RESEND_API_KEY` (server-side secret only)
- Sender intended: `NGMS Website <leads@nextgensolarmaintenance.co.za>`
- Recipient intended: `info.nextgensolution1@gmail.com`
- Environment variables: `RESEND_FROM_EMAIL`, `NGMS_ENQUIRY_TO_EMAIL`
- Sender-domain verification and real inbox delivery remain unverified until configured and tested in the deployment environment.

See `docs/INTEGRATIONS.md`.

## 7. SEO and content requirements

- Canonical public site URL must be `https://www.nextgensolarmaintenance.co.za` once production cutover is approved.
- Staging/preview must be non-indexable and must not become canonical.
- Keep unique title and description metadata for every public route and service page.
- Add Open Graph and social preview imagery using approved NGMS assets.
- Generate sitemap and robots rules from the actual public route inventory.
- Use `en-ZA`, South African spelling, local service-area wording and ZAR formatting.
- Do not publish fabricated reviews, project claims, accreditations, registrations, service guarantees or customer photos.
- Ensure public project images have descriptive alt text and approved rights.
- Admin routes and private documents must remain excluded from indexing and inaccessible without authorisation.

## 8. Visual system and acceptance criteria

- Primary palette: black `#0B0B0B`, orange `#FF6A00`, white, charcoal and readable greys.
- Lime `#B7F34A` is an accent only, not a competing primary colour.
- Remove blue/teal/green alternate theme options from the public brand experience.
- Body copy, placeholders, form labels, buttons, navigation and footer links must meet WCAG AA contrast where applicable.
- Orange primary buttons use dark text for readable contrast.
- Typography must use a clear hierarchy, consistent line-height, responsive sizing and no clipped headings.
- Responsive checks required at 360px, 390px, 768px, 1024px and desktop widths.
- Keyboard focus, reduced-motion preferences, form errors and success states must be visible and accessible.
- Images must preserve aspect ratio, avoid text overlays that reduce contrast, and use responsive sizes.

## 9. Implementation completed in this branch

- Added a central WhatsApp helper with the confirmed business number and South African number normalisation.
- Added visible WhatsApp entry points in the site header and contact page.
- Added post-enquiry WhatsApp continuation with a prefilled reference and customer scope.
- Added server-side Resend notification helper using the Resend REST API.
- Changed enquiry processing so the database transaction completes before email delivery is attempted.
- Email delivery failure does not roll back a saved enquiry or cause the customer to resubmit.
- Added integration environment variables and operator verification notes.
- Removed alternate public theme options and locked the Solar Forge palette.
- Improved contrast for form fields, secondary buttons, muted copy and focus states; added reduced-motion handling.

## 10. Verification and release gate

Not yet verified:
- GitHub Actions CI on this implementation branch.
- TypeScript, lint, production build and full route smoke tests after the changes.
- Resend sender-domain verification, API acceptance and actual inbox delivery.
- WhatsApp desktop/mobile launch against the business account.
- Real HostAfrica staging deployment and private file persistence.
- PostgreSQL backup and restore.
- Responsive visual and accessibility audit in a browser.

Acceptance evidence required:
1. Passing CI run (typecheck, lint, database migration/smoke and production build).
2. Staging enquiry saved once in PostgreSQL with a stable reference.
3. Email received at the intended mailbox with valid sender identity and reply-to behaviour.
4. WhatsApp opens the correct NGMS business chat with a readable prefilled message.
5. No console/runtime errors across the public route inventory.
6. No contrast, overflow or layout defects at the target viewport sizes.
7. Role/permission checks and private media/document access tests pass.
8. Rollback instructions and database/media backup restore are documented.

## 11. Remaining implementation backlog

P0 - before preview acceptance:
- Run and fix CI; inspect any missing page, component or runtime failures.
- Configure and verify Resend in staging; test delivery and failure behaviour.
- Test WhatsApp on mobile and desktop.
- Align all canonical metadata and deployment docs to the requested production domain.
- Browser QA for all public routes and responsive breakpoints.

P1 - before production launch:
- Finish before/after public gallery, approval and media publishing workflow.
- Complete quotation PDF/email workflow and invoice/payment lifecycle.
- Add rate limiting, authentication throttling, MFA and security headers.
- Complete privacy notice, retention policy and POPIA operational review.
- Confirm HostAfrica Node, PostgreSQL and storage capabilities; configure backups and test restore.
- Add monitoring, error reporting and operational runbooks.

P2 - subsequent platform phases:
- Scheduling calendar, weather integration and customer portal.
- Time sheets, payroll and overhead allocation.
- Supplier reconciliation and full purchase order lifecycle.
- AI-assisted enquiry triage and drafting with human approval.

## 12. Existing staging source audit (read-only)

The current `ngms-hostafrica-staging` source was inspected as a reference only. It was not modified by this isolated-repository change.

- `app/api/contact/route.ts` returns HTTP 503 when `RESEND_API_KEY` is absent and returns an email-delivery error when Resend rejects the request. The contact form therefore treats email-provider failure as total enquiry failure.
- The inspected staging contact endpoint sends a Resend email but does not persist the enquiry to the standalone PostgreSQL CRM. A failed email can therefore leave no durable lead record.
- The staging repository's `lib/site.ts` already contains the correct WhatsApp number, `27631387945`, and its `waLink` helper builds a valid `wa.me` URL. The core destination number was not the issue in that source.
- The staging `components/WhatsAppFab.tsx` uses a red border/glow (`#ff3030`), which conflicts with the NGMS Solar Forge palette. The new application replaces this with orange and restrained lime accents.
- The existing staging source has a separate application/release lifecycle. Do not copy this branch into it or couple its runtime to this standalone repository.

The new platform resolves the key failure mode by committing the enquiry to PostgreSQL first, then attempting Resend independently and reporting notification state separately.

## 13. Change control

This branch is a preview proposal. Do not merge to `main`, deploy to production, alter production DNS, run production migrations or change existing websites without explicit user approval.
