---
name: release-check
description: Check the app is ready to release and give the HostAfrica update steps.
disable-model-invocation: true
---
1. Run `npm run typecheck` and `npm run build`. Stop and report if either fails.
2. List changed files, and say whether `database/schema.sql` or `.env.example` changed.
3. Give these steps for the owner. Do not run them without approval:
   1. Back up with `scripts/backup.sh` and keep the files.
   2. Upload the code.
   3. `npm ci`
   4. `npm run db:migrate` (needs the `DB_*` variables)
   5. `npm run build`
   6. Restart the Node.js app.
4. After restart, check `/api/health`, the enquiry form, `/login` and the WhatsApp links.
