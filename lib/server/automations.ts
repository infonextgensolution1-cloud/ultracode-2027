import "server-only";
import { randomUUID } from "node:crypto";
import { execute, rows } from "@/lib/server/db";
import { followUpStep } from "@/lib/insights";
import { quoteStepMessage } from "@/lib/messages";
import { sendCustomerEmail } from "@/lib/server/notify";
import { sendWhatsAppText } from "@/lib/server/whatsapp";

const GOOGLE_WRITE_REVIEW = "https://search.google.com/local/writereview?placeid=ChIJA4Z3AZU_jUURHiApfVOkoNY";

export type AutomationCandidate = {
  automation_key: string;
  entity_type: "quotation" | "invoice" | "job";
  entity_id: string;
  customer_name: string;
  reference: string;
  phone: string;
  email: string;
  subject: string;
  message: string;
};

let tableEnsured = false;
async function ensureAutomationTable(): Promise<void> {
  if (tableEnsured) return;
  await execute(`
    CREATE TABLE IF NOT EXISTS automation_events (
      id CHAR(36) NOT NULL PRIMARY KEY,
      automation_key VARCHAR(60) NOT NULL,
      entity_type VARCHAR(40) NOT NULL,
      entity_id VARCHAR(80) NOT NULL,
      recipient VARCHAR(254) NOT NULL DEFAULT '',
      channel VARCHAR(30) NOT NULL DEFAULT 'log',
      status VARCHAR(20) NOT NULL DEFAULT 'Sent',
      message_preview VARCHAR(500) NOT NULL DEFAULT '',
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      UNIQUE KEY uq_automation_once (automation_key,entity_type,entity_id),
      KEY idx_automation_created (created_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);
  tableEnsured = true;
}

/** Collects due Quote Follow-Ups (Day 2/5/10), 24h Post-Invoice Review Nudges, and 4-Month Solar / Pre-Winter Recalls. */
export async function collectDueAutomations(): Promise<AutomationCandidate[]> {
  await ensureAutomationTable();
  const year = new Date().getUTCFullYear();
  const month = new Date().getUTCMonth() + 1; // 1..12 (March–May = pre-winter in Western Cape)
  const halfYear = month <= 6 ? "H1" : "H2";

  const [sentQuotes, paidInvoices, solarRecalls, winterRecalls, alreadySent] = await Promise.all([
    // 1. Day 2, 5, 10 unaccepted Sent Quotations
    rows(`
      SELECT d.id,d.reference,d.customer_name,d.amount_cents,
             COALESCE(c.primary_phone,'') AS phone,COALESCE(c.primary_email,'') AS email,
             DATEDIFF(CURDATE(),DATE(COALESCE((SELECT MAX(l.created_at) FROM quote_public_links l WHERE l.document_id=d.id),d.updated_at))) AS days
      FROM documents d
      LEFT JOIN customers c ON c.id=d.customer_id
      WHERE d.kind='Quotation' AND d.status='Sent'
      ORDER BY days DESC LIMIT 120
    `),
    // 2. Paid Invoices >= 24h ago (within last 30 days) for Google Business Profile review nudge
    rows(`
      SELECT d.id,d.reference,d.customer_name,
             COALESCE(c.primary_phone,'') AS phone,COALESCE(c.primary_email,'') AS email,
             COALESCE((SELECT j.service FROM jobs j WHERE j.source_document_id IN (d.id,d.source_document_id) LIMIT 1),'property maintenance') AS service,
             COALESCE((SELECT j.area FROM jobs j WHERE j.source_document_id IN (d.id,d.source_document_id) LIMIT 1),'the Helderberg') AS area
      FROM documents d
      LEFT JOIN customers c ON c.id=d.customer_id
      WHERE d.kind='Invoice' AND d.status='Paid'
        AND d.updated_at <= DATE_SUB(UTC_TIMESTAMP(), INTERVAL 24 HOUR)
        AND d.updated_at >= DATE_SUB(UTC_TIMESTAMP(), INTERVAL 30 DAY)
      LIMIT 80
    `),
    // 3a. 4-Month Solar Panel Cleaning Recall (115..200 days since completed solar job)
    rows(`
      SELECT j.id,j.reference,j.customer_name,j.area,
             COALESCE(c.primary_phone,'') AS phone,COALESCE(c.primary_email,'') AS email
      FROM jobs j
      LEFT JOIN customers c ON c.id=j.customer_id
      WHERE j.status='Completed'
        AND LOWER(j.service) LIKE '%solar%'
        AND DATEDIFF(CURDATE(),DATE(j.updated_at)) BETWEEN 115 AND 200
      LIMIT 80
    `),
    // 3b. Pre-Winter Waterproofing & Gutter Recall (March–May, or 320..400 days since last roof/waterproofing job)
    rows(`
      SELECT j.id,j.reference,j.customer_name,j.service,j.area,
             COALESCE(c.primary_phone,'') AS phone,COALESCE(c.primary_email,'') AS email,
             DATEDIFF(CURDATE(),DATE(j.updated_at)) AS age_days
      FROM jobs j
      LEFT JOIN customers c ON c.id=j.customer_id
      WHERE j.status='Completed'
        AND (LOWER(j.service) LIKE '%waterproof%' OR LOWER(j.service) LIKE '%gutter%' OR LOWER(j.service) LIKE '%roof%')
        AND (DATEDIFF(CURDATE(),DATE(j.updated_at)) BETWEEN 320 AND 400 OR (${month >= 3 && month <= 5 ? "1=1" : "1=0"} AND DATEDIFF(CURDATE(),DATE(j.updated_at)) >= 150))
      LIMIT 80
    `),
    rows("SELECT automation_key,entity_type,entity_id FROM automation_events WHERE created_at >= DATE_SUB(UTC_TIMESTAMP(), INTERVAL 400 DAY)"),
  ]);

  const done = new Set(alreadySent.map((r) => `${r.automation_key}|${r.entity_type}|${r.entity_id}`));
  const out: AutomationCandidate[] = [];

  for (const q of sentQuotes) {
    const step = followUpStep(Number(q.days || 0));
    if (!step) continue;
    const key = `quote_followup_${step.toLowerCase().replace(/\s+/g, "_")}`;
    const id = String(q.id);
    if (done.has(`${key}|quotation|${id}`)) continue;
    if (!q.phone && !q.email) continue;
    out.push({
      automation_key: key,
      entity_type: "quotation",
      entity_id: id,
      customer_name: String(q.customer_name),
      reference: String(q.reference),
      phone: String(q.phone || ""),
      email: String(q.email || ""),
      subject: `NextGen Solar quotation ${q.reference} (${step} follow-up)`,
      message: quoteStepMessage(step, String(q.customer_name), String(q.reference), Number(q.amount_cents || 0)),
    });
  }

  for (const inv of paidInvoices) {
    const key = "google_review_24h";
    const id = String(inv.id);
    if (done.has(`${key}|invoice|${id}`)) continue;
    if (!inv.phone && !inv.email) continue;
    const loc = String(inv.area || "").trim() ? ` in ${inv.area}` : "";
    out.push({
      automation_key: key,
      entity_type: "invoice",
      entity_id: id,
      customer_name: String(inv.customer_name),
      reference: String(inv.reference),
      phone: String(inv.phone || ""),
      email: String(inv.email || ""),
      subject: `Thank you for choosing NextGen Solar (${inv.reference})`,
      message: `Hi ${inv.customer_name}, thank you for choosing NextGen Solar for your ${String(inv.service).toLowerCase()}${loc}! If everything is to your satisfaction, a quick Google review really helps local Helderberg homeowners find us:\n${GOOGLE_WRITE_REVIEW}\n\nNextGen Solar · 063 138 7945`,
    });
  }

  for (const job of solarRecalls) {
    const key = `solar_recall_4m_${year}_${halfYear}`;
    const id = String(job.id);
    if (done.has(`${key}|job|${id}`)) continue;
    if (!job.phone && !job.email) continue;
    out.push({
      automation_key: key,
      entity_type: "job",
      entity_id: id,
      customer_name: String(job.customer_name),
      reference: String(job.reference),
      phone: String(job.phone || ""),
      email: String(job.email || ""),
      subject: `4-Month Solar Panel Clean Reminder — 15% Plan Discount`,
      message: `Hi ${job.customer_name}, it’s been ~4 months since NextGen Solar cleaned your solar panels${job.area ? " in " + job.area : ""}. Coastal salt and dust build up quickly — reply here to book your next soft wash, or switch to our 4–6 month Maintenance Plan for 15% OFF and priority booking!\n\nNextGen Solar · 063 138 7945`,
    });
  }

  for (const job of winterRecalls) {
    const key = `winter_roof_recall_${year}`;
    const id = String(job.id);
    if (done.has(`${key}|job|${id}`)) continue;
    if (!job.phone && !job.email) continue;
    out.push({
      automation_key: key,
      entity_type: "job",
      entity_id: id,
      customer_name: String(job.customer_name),
      reference: String(job.reference),
      phone: String(job.phone || ""),
      email: String(job.email || ""),
      subject: `Pre-Winter Waterproofing & Gutter Check — NextGen Solar`,
      message: `Hi ${job.customer_name}, ahead of Cape winter rain, NextGen Solar is scheduling free Helderberg roof, parapet & gutter checks${job.area ? " in " + job.area : ""}. Reply here if you’d like us to inspect your roof before the next cold front!\n\nNextGen Solar · 063 138 7945`,
    });
  }

  return out;
}

/** Dispatches due automations via WhatsApp Cloud API + Customer Email and logs each idempotently. */
export async function runDueAutomations(): Promise<{
  due: number;
  dispatched: number;
  queued_manual: number;
  items: Array<{ key: string; reference: string; customer: string; channel: string }>;
}> {
  const candidates = await collectDueAutomations();
  let dispatched = 0;
  let queuedManual = 0;
  const items: Array<{ key: string; reference: string; customer: string; channel: string }> = [];

  for (const c of candidates) {
    const waRes = c.phone ? await sendWhatsAppText(c.phone, c.message) : { sent: false, to: "" };
    const emailSent = c.email ? await sendCustomerEmail({ to: c.email, subject: c.subject, text: c.message }) : false;

    const channels = [waRes.sent ? "whatsapp" : "", emailSent ? "email" : ""].filter(Boolean);
    const channel = channels.length > 0 ? channels.join("+") : "logged-ready";
    const status = channels.length > 0 ? "Sent" : "Prepared";
    if (channels.length > 0) dispatched++;
    else queuedManual++;

    await execute(
      "INSERT IGNORE INTO automation_events (id,automation_key,entity_type,entity_id,recipient,channel,status,message_preview) VALUES (?,?,?,?,?,?,?,?)",
      [
        randomUUID(),
        c.automation_key,
        c.entity_type,
        c.entity_id,
        (c.phone || c.email).slice(0, 254),
        channel,
        status,
        c.message.slice(0, 490),
      ],
    );
    items.push({ key: c.automation_key, reference: c.reference, customer: c.customer_name, channel });
  }

  return { due: candidates.length, dispatched, queued_manual: queuedManual, items };
}
