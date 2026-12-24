import "server-only";
import { access, constants } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { AuthError, hashPassword, requestIpHash, SESSION_COOKIE, verifyPassword, type StaffUser } from "@/lib/server/auth";
import { execute, row, rows } from "@/lib/server/db";
import { AGE_BUCKETS, ageBucket, daysBetween, findClashes, findDuplicates, followUpStep, lastMonths, percent, reminderTone, scoreLead, toCsv } from "@/lib/insights";

const SA_NOW = "DATE_ADD(UTC_TIMESTAMP(),INTERVAL 2 HOUR)";
const PAID = "(SELECT COALESCE(SUM(p.amount_cents),0) FROM invoice_payments p WHERE p.document_id=d.id)";
const today = () => new Date(Date.now() + 2 * 3600000).toISOString().slice(0, 10);
const s = (v: unknown) => String(v ?? "");
const n = (v: unknown) => Number(v ?? 0);
const iso = (unix: unknown) => new Date(n(unix) * 1000).toISOString();

async function money() {
  const now = today(), months = lastMonths(now, 6), from = months[0] + "-01";
  const [income, spend, open, jobs] = await Promise.all([
    rows("SELECT DATE_FORMAT(DATE_ADD(paid_at,INTERVAL 2 HOUR),'%Y-%m') AS m,SUM(amount_cents) AS total FROM invoice_payments WHERE paid_at>=DATE_SUB(?,INTERVAL 2 HOUR) GROUP BY m", [from]),
    // Cash out: paid expenses plus paid purchases.
    rows(`SELECT m,SUM(total) AS total FROM (
        SELECT DATE_FORMAT(expense_date,'%Y-%m') AS m,amount_cents AS total FROM expenses WHERE status='Paid' AND expense_date>=?
        UNION ALL SELECT DATE_FORMAT(purchased_at,'%Y-%m'),total_cents FROM purchase_records WHERE status='Paid' AND purchased_at>=?) x GROUP BY m`, [from, from]),
    rows(`SELECT d.id,d.reference,d.customer_name,d.due_date,c.primary_phone AS phone,c.primary_email AS email,d.amount_cents-${PAID} AS balance_cents
        FROM documents d LEFT JOIN customers c ON c.id=d.customer_id WHERE d.kind='Invoice' AND d.status IN ('Sent','Overdue') HAVING balance_cents>0 ORDER BY d.due_date LIMIT 500`),
    rows(`SELECT j.id,j.reference,j.customer_name,j.service,j.status,
        COALESCE((SELECT SUM(d.amount_cents-d.vat_cents) FROM documents d WHERE d.kind='Invoice' AND d.status<>'Cancelled' AND d.source_document_id=j.source_document_id),0) AS invoiced_cents,
        j.labour_cost_cents+j.material_cost_cents+COALESCE((SELECT SUM(e.amount_cents) FROM expenses e WHERE e.job_id=j.id AND e.status<>'Rejected'),0) AS cost_cents
        FROM jobs j WHERE j.status<>'Cancelled' ORDER BY j.created_at DESC LIMIT 100`),
  ]);
  const valueFor = (list: typeof income, m: string) => n(list.find(x => x.m === m)?.total);
  const cashflow = months.map(m => ({ month: m, income_cents: valueFor(income, m), spend_cents: valueFor(spend, m) }));
  const debtors = open.map(v => {
    const late = v.due_date ? Math.max(0, daysBetween(s(v.due_date), now)) : 0;
    return { ...v, balance_cents: n(v.balance_cents), days_late: late, bucket: ageBucket(v.due_date ? s(v.due_date) : null, now), tone: reminderTone(late) };
  });
  const ageing = AGE_BUCKETS.map(bucket => ({ bucket, total_cents: debtors.filter(d => d.bucket === bucket).reduce((a, d) => a + d.balance_cents, 0) }));
  const profitability = jobs.filter(j => n(j.invoiced_cents) || n(j.cost_cents)).map(j => {
    const invoiced = n(j.invoiced_cents), cost = n(j.cost_cents);
    return { ...j, invoiced_cents: invoiced, cost_cents: cost, profit_cents: invoiced - cost, margin: invoiced ? percent(invoiced - cost, invoiced) : null };
  });
  const current = cashflow[cashflow.length - 1], previous = cashflow[cashflow.length - 2];
  return { cashflow, current, previous, ageing, debtors, outstanding_cents: debtors.reduce((a, d) => a + d.balance_cents, 0), profitability };
}

async function sales() {
  const [leads, bySource, quotes] = await Promise.all([
    rows(`SELECT id,reference,customer_name,service,area,phone,email,details,preferred_date,status,DATEDIFF(CURDATE(),DATE(created_at)) AS age FROM enquiries WHERE status IN ('New','Contacted','Site visit') ORDER BY created_at DESC LIMIT 200`),
    rows("SELECT source,COUNT(*) AS total,SUM(status IN ('Won','Converted') OR EXISTS(SELECT 1 FROM quote_public_links l WHERE l.enquiry_id=enquiries.id AND l.decision='Accepted')) AS won,SUM(status IN ('Quoted','Won','Converted')) AS quoted FROM enquiries GROUP BY source ORDER BY total DESC"),
    rows(`SELECT d.id,d.reference,d.customer_name,d.amount_cents,c.primary_phone AS phone,c.primary_email AS email,
        DATEDIFF(CURDATE(),DATE(COALESCE((SELECT MAX(l.created_at) FROM quote_public_links l WHERE l.document_id=d.id),d.updated_at))) AS days
        FROM documents d LEFT JOIN customers c ON c.id=d.customer_id WHERE d.kind='Quotation' AND d.status='Sent' ORDER BY days DESC LIMIT 200`),
  ]);
  const scored = leads.map(l => ({ id: l.id, reference: l.reference, customer_name: l.customer_name, service: l.service, area: l.area, phone: l.phone, email: l.email, age: n(l.age),
    ...scoreLead({ service: s(l.service), area: s(l.area), phone: s(l.phone), email: s(l.email), details: s(l.details), preferredDate: l.preferred_date ? s(l.preferred_date) : null, ageDays: n(l.age) }) }))
    .sort((a, b) => b.score - a.score);
  const sources = bySource.map(x => ({ source: s(x.source), total: n(x.total), quoted: n(x.quoted), won: n(x.won), win_rate: percent(n(x.won), n(x.total)) }));
  const followUps = quotes.map(q => ({ ...q, step: followUpStep(n(q.days)) })).filter(q => q.step);
  return { leads: scored, sources, followUps };
}

async function planner() {
  const [bookings, maintenance, completed, stock] = await Promise.all([
    rows(`SELECT id,title,customer_name,area,assigned_to,scheduled_start,scheduled_end FROM (
        SELECT id,title,customer_name,area,assigned_to,scheduled_start,scheduled_end,status FROM schedules
        UNION ALL SELECT id,CONCAT(reference,' ',service),customer_name,area,assigned_to,scheduled_start,scheduled_end,status FROM jobs WHERE scheduled_start IS NOT NULL) b
        WHERE status NOT IN ('Completed','Cancelled') AND DATE(DATE_ADD(scheduled_start,INTERVAL 2 HOUR)) BETWEEN DATE(${SA_NOW}) AND DATE_ADD(DATE(${SA_NOW}),INTERVAL 7 DAY)
        ORDER BY scheduled_start LIMIT 200`),
    rows(`SELECT p.id,p.customer_name,p.service,p.property_area,p.next_due_date,p.amount_cents,c.primary_phone AS phone,c.primary_email AS email FROM maintenance_plans p LEFT JOIN customers c ON c.id=p.customer_id
        WHERE p.status IN ('Active','Due') AND p.next_due_date IS NOT NULL AND p.next_due_date<=DATE_ADD(DATE(${SA_NOW}),INTERVAL 30 DAY) ORDER BY p.next_due_date LIMIT 100`),
    rows(`SELECT j.id,j.reference,j.customer_name,j.service,c.primary_phone AS phone,c.primary_email AS email FROM jobs j LEFT JOIN customers c ON c.id=j.customer_id
        WHERE j.status='Completed' AND j.updated_at>=DATE_SUB(NOW(),INTERVAL 14 DAY) ORDER BY j.updated_at DESC LIMIT 50`),
    rows(`SELECT m.id,m.name,m.unit,m.quantity,m.minimum_quantity,s.name AS supplier_name,s.phone,s.email FROM materials m LEFT JOIN suppliers s ON s.id=m.supplier_id
        WHERE m.status<>'Discontinued' AND (m.quantity<m.minimum_quantity OR m.status IN ('Low stock','Out of stock') OR (m.minimum_quantity>0 AND m.quantity<=m.minimum_quantity)) ORDER BY s.name,m.name LIMIT 200`),
  ]);
  const clashes = findClashes(bookings.map(b => ({ id: s(b.id), start: s(b.scheduled_start), end: b.scheduled_end ? s(b.scheduled_end) : null, who: s(b.assigned_to) })));
  return { bookings: bookings.map(b => ({ ...b, clash: clashes.has(s(b.id)) })), maintenance, completed,
    reorder: stock.map(m => ({ ...m, suggested: Math.max(1, Math.ceil(n(m.minimum_quantity) * 2 - n(m.quantity))) })) };
}

async function search(q: string) {
  const term = q.trim().slice(0, 80);
  if (term.length < 2) return { items: [] };
  const like = "%" + term.replace(/[\\%_]/g, "\\$&") + "%";
  const items = await rows(`
    (SELECT 'Customer' AS kind,id,display_name AS title,CONCAT_WS(' · ',primary_phone,primary_email) AS detail,'/admin/customers' AS href FROM customers WHERE display_name LIKE ? OR primary_phone LIKE ? OR primary_email LIKE ? LIMIT 8)
    UNION ALL (SELECT 'Enquiry',id,CONCAT(reference,' ',customer_name),service,'/admin/enquiries' FROM enquiries WHERE reference LIKE ? OR customer_name LIKE ? OR phone LIKE ? LIMIT 8)
    UNION ALL (SELECT 'Job',id,CONCAT(reference,' ',customer_name),service,'/admin/jobs' FROM jobs WHERE reference LIKE ? OR customer_name LIKE ? OR service LIKE ? LIMIT 8)
    UNION ALL (SELECT kind,id,CONCAT(reference,' ',customer_name),status,CONCAT('/admin/documents/',id) FROM documents WHERE reference LIKE ? OR customer_name LIKE ? LIMIT 8)`,
    [like, like, like, like, like, like, like, like, like, like, like]);
  return { items };
}

const EXPORTS: Record<string, string> = {
  customers: "SELECT display_name,customer_type,primary_phone,primary_email,service_address,billing_address,created_at FROM customers ORDER BY display_name",
  enquiries: "SELECT reference,customer_name,phone,email,service,area,status,source,created_at,details FROM enquiries ORDER BY created_at DESC",
  jobs: "SELECT reference,customer_name,service,area,status,scheduled_start,assigned_to,labour_cost_cents/100 AS labour_rand,material_cost_cents/100 AS material_rand FROM jobs ORDER BY created_at DESC",
  documents: "SELECT reference,kind,customer_name,status,issue_date,due_date,subtotal_cents/100 AS subtotal_rand,vat_cents/100 AS vat_rand,amount_cents/100 AS total_rand FROM documents ORDER BY created_at DESC",
  payments: "SELECT d.reference,d.customer_name,p.paid_at,p.method,p.amount_cents/100 AS amount_rand,p.reference AS payment_reference FROM invoice_payments p JOIN documents d ON d.id=p.document_id ORDER BY p.paid_at DESC",
  expenses: "SELECT expense_date,category,description,amount_cents/100 AS amount_rand,status,invoice_reference FROM expenses ORDER BY expense_date DESC",
};

function ownerOnly(user: StaffUser, what: string) {
  if (user.role !== "owner" && user.role !== "admin") throw new AuthError(`Only an owner or administrator can ${what}.`, 403);
}

async function health() {
  const env = (name: string) => Boolean(process.env[name]?.trim());
  const checks: { name: string; ok: boolean; fix: string }[] = [
    { name: "Session secret (48+ characters)", ok: (process.env.SESSION_SECRET?.length ?? 0) >= 48, fix: "Set SESSION_SECRET." },
    { name: "Public address", ok: env("APP_BASE_URL"), fix: "Set APP_BASE_URL so customer links use the right domain." },
    { name: "Enquiry email alerts", ok: env("SMTP_HOST") && env("SMTP_FROM") && env("NOTIFY_EMAIL"), fix: "Set SMTP_HOST, SMTP_FROM and NOTIFY_EMAIL." },
    { name: "Bank account on documents", ok: env("NGMS_BANK_ACCOUNT"), fix: "Set NGMS_BANK_ACCOUNT." },
    { name: "Business address on payslips", ok: env("NGMS_BUSINESS_ADDRESS"), fix: "Set NGMS_BUSINESS_ADDRESS." },
  ];
  let writable = false;
  if (env("MEDIA_ROOT")) writable = await access(process.env.MEDIA_ROOT!, constants.W_OK).then(() => true, () => false);
  checks.push({ name: "Media folder writable", ok: writable, fix: "Set MEDIA_ROOT to a writable folder outside public_html." });
  const size = await row("SELECT COUNT(*) AS tables_count,COALESCE(SUM(data_length+index_length),0) AS bytes FROM information_schema.tables WHERE table_schema=DATABASE()");
  const failed = await row("SELECT COUNT(*) AS total FROM login_attempts WHERE attempted_at>DATE_SUB(NOW(),INTERVAL 24 HOUR)");
  return { checks, tables: n(size?.tables_count), database_bytes: n(size?.bytes), failed_logins_24h: n(failed?.total), node: process.version };
}

async function currentSessionId(): Promise<string> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value ?? "";
  try { return String(JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString()).sid); } catch { return ""; }
}

async function account(method: string, action: string | undefined, input: Record<string, unknown>, user: StaffUser, request: Request) {
  const sid = await currentSessionId();
  const log = (what: string) => execute("INSERT INTO audit_logs (id,actor_id,action,entity_type,entity_id,details_json,ip_hash) VALUES (?,?,?,'staff_user',?,'{}',?)", [randomUUID(), user.id, what, user.id, requestIpHash(request)]);
  if (method === "GET" && !action) {
    const sessions = await rows("SELECT id,user_agent,UNIX_TIMESTAMP(created_at) AS created_unix FROM staff_sessions WHERE user_id=? AND revoked_at IS NULL AND expires_at>UTC_TIMESTAMP() ORDER BY created_at DESC LIMIT 50", [user.id]);
    return { user, sessions: sessions.map(x => ({ user_agent: x.user_agent, created_at: iso(x.created_unix), current: x.id === sid })) };
  }
  const revokeOthers = () => execute("UPDATE staff_sessions SET revoked_at=UTC_TIMESTAMP() WHERE user_id=? AND id<>? AND revoked_at IS NULL", [user.id, sid]);
  if (method === "POST" && action === "sign-out-others") { const r = await revokeOthers(); await log("sign_out_other_devices"); return { revoked: r.affectedRows }; }
  if (method === "POST" && action === "password") {
    const current = typeof input.current === "string" ? input.current.slice(0, 200) : "";
    const next = typeof input.next === "string" ? input.next : "";
    // Shares the sign-in attempt limit so a stolen session cannot guess the password freely.
    const key = user.id.replace(/-/g, "").padEnd(64, "0"), ip = requestIpHash(request);
    const recent = await row("SELECT COUNT(*) AS total FROM login_attempts WHERE email_hash=? AND attempted_at>DATE_SUB(NOW(),INTERVAL 15 MINUTE)", [key]);
    if (n(recent?.total) >= 5) throw new AuthError("Too many attempts. Wait 15 minutes and try again.", 429);
    const record = await row("SELECT password_hash FROM staff_users WHERE id=?", [user.id]);
    if (!record || !await verifyPassword(current, s(record.password_hash))) {
      await execute("INSERT INTO login_attempts (email_hash,ip_hash) VALUES (?,?)", [key, ip]);
      throw new Error("Your current password is incorrect.");
    }
    await execute("UPDATE staff_users SET password_hash=? WHERE id=?", [await hashPassword(next), user.id]);
    await revokeOthers(); await log("password_changed");
    return { saved: true };
  }
  return null;
}

/** Command Centre endpoints under /api/admin. Returns null when the path is not handled here. */
export async function handleCommandCentre(request: Request, method: string, path: string[], input: Record<string, unknown>, user: StaffUser): Promise<Response | null> {
  const [resource, id] = path;
  const json = (data: unknown) => Response.json(data, { headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } });
  if (resource === "account") { const data = await account(method, id, input, user, request); return data ? json(data) : null; }
  if (method !== "GET") return null;
  if (resource === "insights" && id === "money") return json(await money());
  if (resource === "insights" && id === "sales") return json(await sales());
  if (resource === "insights" && id === "planner") return json(await planner());
  if (resource === "search" && !id) return json(await search(new URL(request.url).searchParams.get("q") ?? ""));
  if (resource === "duplicates" && !id) {
    const list = await rows("SELECT id,display_name AS name,primary_phone AS phone,primary_email AS email FROM customers ORDER BY created_at LIMIT 2000");
    return json({ groups: findDuplicates(list.map(c => ({ id: s(c.id), name: s(c.name), phone: s(c.phone), email: s(c.email) }))) });
  }
  if (resource === "activity" && !id) return json({ items: await rows("SELECT a.id,a.action,a.entity_type,a.entity_id,UNIX_TIMESTAMP(a.created_at) AS created_unix,u.name AS actor FROM audit_logs a LEFT JOIN staff_users u ON u.id=a.actor_id ORDER BY a.created_at DESC LIMIT 200").then(list => list.map(a => ({ ...a, created_at: iso(a.created_unix) }))) });
  if (resource === "system-health" && !id) { ownerOnly(user, "view system health"); return json(await health()); }
  if (resource === "export" && id && Object.hasOwn(EXPORTS, id)) {
    ownerOnly(user, "export records");
    const body = "﻿" + toCsv(await rows(EXPORTS[id]) as Record<string, unknown>[]);
    await execute("INSERT INTO audit_logs (id,actor_id,action,entity_type,entity_id,details_json,ip_hash) VALUES (?,?,'export','csv',?,'{}',?)", [randomUUID(), user.id, id, requestIpHash(request)]);
    return new Response(body, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="ngms-${id}-${today()}.csv"`, "Cache-Control": "no-store" } });
  }
  return null;
}
