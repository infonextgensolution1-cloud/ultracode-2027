# Code review: open pull requests 8, 9 and 13

Reviewed 24 December 2026 against `main` at `977ef89`. The current branch has no changes of its own, so this covers the three open draft pull requests. Line numbers refer to each pull request's own branch.

## Summary

None of the three is ready to merge. **PR 9** (enquiries CRM) is solid work: SQL is parameterised, the new endpoints refuse signed-out requests, and the migration ran twice without harm. However, its main feature, the "Waiting on you" flag, gives wrong answers, and it makes every admin page scroll sideways on a phone. **PR 13** (Google Drive fix) has a sensible code change, but its live-update script will always stop before doing anything, because it expects a signed-out visitor to get a page that redirects to login. It stops safely. **PR 8** (homepage look) conflicts with the approved Workshop Depth design, and its new headline styling has no effect. I found no SQL injection, XSS or sign-in bypass in any of them.

| PR | Title | Critical | Warnings | Assessment |
|---|---|---|---|---|
| [9](https://github.com/infonextgensolution1-cloud/ultracode-2027/pull/9) | Enquiries inbox and enquiry page | 2 | 8 | REQUEST_CHANGES |
| [13](https://github.com/infonextgensolution1-cloud/ultracode-2027/pull/13) | Google over IPv4 and live update script | 1 | 3 | REQUEST_CHANGES |
| [8](https://github.com/infonextgensolution1-cloud/ultracode-2027/pull/8) | New homepage look | 1 | 3 | REQUEST_CHANGES |

### What was checked

| Check, on each PR merged with current `main` | PR 9 | PR 13 | PR 8 |
|---|---|---|---|
| Merges cleanly | Yes | Yes | **No**, `app/(site)/layout.tsx` |
| Typecheck and production build | Pass | Pass | Pass, after resolving the conflict |
| Tests | 40 of 40 | 32 of 32 | 32 of 32 |

PR 9 was also run against a test MariaDB database, through its API and in a phone-sized browser. PR 8 was compared with `main` at 390px and 1366px wide. PR 13's script was read and its health check tested, but the script was not run. Nothing was run on HostAfrica; the live site was only sent three ordinary page requests.

## Critical issues

"Critical" here means the change does not do its main job.

### C1. PR 13: the live update script always stops
- **File:** `scripts/live-drive-fix.sh:25` (used at line 41)
- **Problem:** `site_ok` needs `/admin/files` to return 200. Signed-out visitors are redirected to login, so it returns 307. The live site returned `307 -> /login` when checked. The script therefore ends with "The live site does not answer normally right now". The live site is not changed, but the fix never installs.
- **Fix:** expect the redirect.
  ```bash
  "$(code "$SITE/admin/files")" == 307
  ```

### C2. PR 9: an enquiry still says "Waiting on you" after you send the quote
- **File:** `lib/enquiry-crm.ts:23`, used at `lib/server/enquiry-crm.ts:27`
- **Problem:** `quote_sent` is not counted as contact with the customer. In testing, sharing a quote moved the enquiry to Quoted but left it flagged "Waiting on you", at the top of the inbox.
- **Fix:** add `"quote_sent"` to `STAFF_CONTACT_KINDS`, remove it from the second half of `ACTIVITY_KINDS`, and add a test.

### C3. PR 9: the staging script cannot run
- **File:** `scripts/stage-branch.sh:99-100`
- **Problem:** it needs `scripts/staging-files.txt`, which is not in the branch. It always stops after taking its backups, so the PR cannot be put on staging for your approval this way.
- **Fix:** commit the file list. Include every changed app file, `database/schema.sql` and `scripts/migrate.mjs`.

### C4. PR 8: conflicts with the approved design, and the new headline does nothing
- **Files:** `app/(site)/layout.tsx:24`, `app/(site)/homepage-v3.css:24-36`
- **Problem:** the branch predates the approved Workshop Depth design, and both want to load last. The large headline is also overridden by `!important` rules in `homepage-2027.css:459`. Measured headline size, line height and letter spacing are identical to `main`: 33.6px on a phone and 64.2px on desktop, not the intended 56px to 140px. The square button corners are overridden too (still 4px).
- **Fix:** decide first whether you still want this look now that Workshop Depth is approved. If not, close the PR. If so, rebuild it on current `main` as edits to the existing rules, not another override file.

## Warnings

### PR 9: Enquiries CRM

**W1. Every admin page scrolls sideways on a phone.** `components/AdminShell.tsx:27`, `components/centre/centre.css:18`
The new "+ Enquiry" button makes the top bar 26px too wide at 390px. `main` has no overflow.
*Fix:* hide the breadcrumb or avatar on small screens, or shorten the button to "+". The button is also 34px high; use 44px.

**W2. All existing open enquiries become "Waiting on you" on day one.** `lib/enquiry-crm.ts:86`
Old records have no timeline, so none count as answered. Contacted and Quoted test records were both flagged after the migration.
*Fix:* have the migration add one starting timeline entry for enquiries already past New.

**W3. "+ Enquiry" stops working after you close the form.** `components/crm/EnquiryInbox.tsx:27`
Closing leaves `?add=1` in the address, so pressing the button again does nothing.
*Fix:* on close, call `router.replace("/admin/enquiries")`.

**W4. Tapping Call or WhatsApp counts as having contacted the customer.** `components/crm/EnquiryInbox.tsx:91-92`, `components/crm/EnquiryDetail.tsx:56-58`, `lib/server/enquiry-crm.ts:167-171`
An accidental tap or unanswered call clears the flag and moves New to Contacted. The dashboard list only shows New enquiries, so it disappears there too, and a real lead could be missed.
*Fix:* ask "Did you reach them?" on return, or log the tap without changing the stage or flag.

**W5. The older status endpoint skips the new rules.** `app/api/admin/[...path]/route.ts:987`
It can set Lost with no reason, writes no timeline entry and leaves the old next step in place. All three happened in testing.
*Fix:* send enquiry status changes through `changeStage`.

**W6. Sharing a quote can half-complete.** `app/api/admin/[...path]/route.ts:323-332`
The steps are separate writes, and this PR adds another. When the timeline write was made to fail, the quote was marked Sent and a link was created, but you got an error and never saw the link.
*Fix:* put all the writes in one `transaction`.

**W7. Times may show two hours ahead.** `components/crm/shared.ts:29`, `lib/enquiry-crm.ts:57`
The code reads database times as UTC, but `lib/server/db.ts` does not set the database session to UTC. With a test database on South African time, a new enquiry's time was read two hours into the future. I could not check HostAfrica's setting.
*Fix:* run `SELECT NOW(), UTC_TIMESTAMP();` on the server. If they differ, plan the change for the whole app, because other screens use the same connection.

**W8. The new server code has no tests.** `lib/server/enquiry-crm.ts`
The tests cover only the pure helper functions, which is why C2 passed.
*Fix:* add tests for sharing a quote, changing stage and quick add.

### PR 13: Google Drive fix

**W9. The health check accepts a site that is already broken.** `scripts/live-drive-fix.sh:25,40`
It compares `/api/health` with whatever it returned at the start, even a 503.
*Fix:* require 200 before starting and after switching.

**W10. A dropped connection during the switch could take the site down.** `scripts/live-drive-fix.sh:115-118`
Only command errors trigger the restore. A closed terminal between the two `mv` commands leaves the app without its build.
*Fix:* add `trap restore HUP INT TERM` beside line 115, and tell the operator to run it with `nohup`.

**W11. It checks for another deploy but does not block one.** `scripts/live-drive-fix.sh:31`
It looks for `tmp/deploy.lock` but never creates it, so another deploy could start during the build.
*Fix:* create the lock after the checks and remove it on every exit.

### PR 8: Homepage look

**W12. It changes more than the homepage.** `app/(site)/homepage-v3.css:1-4,43`
The file says other pages are untouched, but `.ngx` is also used on Services, individual service pages, Contact, Price list and Maintenance packages. The small heading on Contact did change colour.
*Fix:* limit the rules to a homepage-only class.

**W13. It changes the approved phone layout.** `app/(site)/homepage-v3.css:20-21,51-52`
At 390px, homepage buttons go from 44px to 48px and the hero is 36px taller. `workshop-depth.css` says the 48px change was held back for your approval.
*Fix:* leave phone sizes alone until you approve a preview.

**W14. The reduced-motion rule can cause flicker.** `app/(site)/homepage-v3.css:96-101`
It shortens animations to 0.01ms without stopping repeating ones. Found by reading, not seen in testing.
*Fix:* add `animation-iteration-count: 1 !important`.

## Suggestions

**Enquiry data (PR 9)**
- Quick add accepted "abc" as a phone number. Use the unused `phoneKey` helper to validate it and warn about duplicates (`lib/server/enquiry-crm.ts:185`).
- An enquiry you add during a phone call is immediately "Waiting on you". Consider counting the call as contact.
- "Ask why the quote was declined" is set on Lost enquiries, which never appear as open or overdue. Give it a date and show it (`app/api/public/quotes/[token]/route.ts:149`).
- Very distant next-step dates show a raw database error. Limit the range (`lib/server/enquiry-crm.ts:115-120`).

**Performance (PR 9)**
- There are no N+1 queries. The inbox loads up to 400 enquiries and counts only those, so totals will be wrong beyond 400. Count in SQL when volumes grow (`lib/server/enquiry-crm.ts:66`).

**Code organisation**
- PR 9: the service list in `components/crm/QuickAddForm.tsx:6` is hardcoded. Use the shared services list.
- PR 9: stage and entry-type buttons are marked as radio buttons but do not support arrow keys (`components/crm/EnquiryDetail.tsx:97,138`).
- PR 8: `--v3-panel` is never used.

**Documentation**
- PR 9: add the seven stages, the staging script and its file list to `README.md`.
- PR 13: the comment "Use IPv4 only" is not exact; the code prefers IPv4 (`server.cjs:7`). The cause is still unconfirmed, as the PR says, so keep the script's Google connection test.
- PR 13: a failed run leaves a full copy of the app in `~/builds`, including any settings files. Note that it should be deleted.

## Overall assessment: REQUEST_CHANGES

Suggested order:
1. **PR 13:** fix C1 and W9 to W11, then run it with your approval.
2. **PR 9:** fix C2, C3 and W1 to W6, check W7 on the server, then review on staging.
3. **PR 8:** decide whether it is still wanted. My recommendation is to close it, because Workshop Depth has replaced it.
