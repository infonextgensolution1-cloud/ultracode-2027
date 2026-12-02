# One unified NGMS admin repo

## What was merged
- `ngms-main` is the application base (Next.js, MariaDB, HostAfrica, built-in sign-in).
- The Claude automations pack is now in `CLAUDE.md` and `.claude/` (its settings were combined with the existing session-start hook).
- `ngms-enterprise-platform` uses a different database layer (Prisma) and sign-in (NextAuth), so its **code was not merged**. Its documents and schema are kept in `docs/enterprise-reference/` for later porting.
  Not carried over as code: purchase orders linked to jobs, crew allocation, structured completion reports, invite-only portal accounts, service image slot screen.

## 20 admin upgrades
| # | Upgrade | Where |
|---|---------|-------|
| 1 | Grouped, collapsible admin menu | Sidebar |
| 2 | Ctrl+K search across customers, enquiries, jobs, documents | Top bar |
| 3 | Cash received, paid out and net, against last month | Money |
| 4 | Six-month cash flow chart | Money |
| 5 | Debtors ageing | Money |
| 6 | Payment reminders: friendly, firm, final | Money |
| 7 | Job profitability and margin | Money |
| 8 | Lead scoring with stale flag | Sales |
| 9 | Quote follow-ups on day 2, 5, 10 | Sales |
| 10 | Win rate by enquiry source | Sales |
| 11 | Seven-day plan with double-booking warning | Planner |
| 12 | Maintenance due reminders | Planner |
| 13 | Thank-you and review request after a job | Planner |
| 14 | Stock reorder list with supplier message | Planner |
| 15 | Duplicate customer finder | Data tools |
| 16 | CSV export (owner/admin, formula-safe, audited) | Data tools |
| 17 | Activity log | Activity |
| 18 | System health checks | System health |
| 19 | Change password and sign out other devices | My account |
| 20 | Admin anti-framing and security headers | `next.config.mjs` |

Also added: unit tests (`npm test`, run in CI).

No database schema changes. Messages are only prepared; you press send.

## Notes
- Cash "paid out" counts expenses and purchases marked Paid. Do not record the same slip as both.
- Job profit counts the job's labour and material costs plus its non-rejected expenses. Do not enter the same cost twice.
- Only invoices linked to a job's quotation count towards that job.
