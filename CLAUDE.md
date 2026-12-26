# NextGen Solar website and admin

Next.js 15 (pinned to 15.5.29: HostAfrica's server is too old to run Next.js 16's compiler, so keep it on 15), React 19, TypeScript, MariaDB (`mysql2`), Node 22. Hosted on HostAfrica DirectAdmin. See `README.md` for deployment.

## Rules
- Never merge to `main`, deploy, or change the live site without the owner's explicit approval.
- Show a staging preview before a design change is approved. Don't change an unapproved mobile layout.
- Preserve existing routes, quotation forms, APIs, SEO metadata and integrations.
- Never commit secrets or bank details. Server variables are listed in `.env.example`.

## Checks
`npm run typecheck`, `npm test` and `npm run build` must pass.

## Design
- Modern, industrial. Black, white and orange, with restrained lime-green accents. No pink.
- Black headers with clearly visible white text.
- Responsive pages, consistent service cards, direct calls to action.
- WhatsApp links must open WhatsApp.
- South African English, prices in rand.

## Where things are
- Public pages: `app/(site)`. Admin and client links: `app/(office)`. API: `app/api`.
- Schema: `database/schema.sql`. Picture positions: `lib/ngms-media-slots.ts`.
