import "server-only";
import { randomUUID } from "node:crypto";
import type { PoolConnection } from "mysql2/promise";
import { execute, executeOn, row, rows, transaction } from "@/lib/server/db";
import { requestIpHash, type StaffUser } from "@/lib/server/auth";
import { scoreLead } from "@/lib/insights";
import {
  ENQUIRY_STAGES, LOST_REASONS, MANUAL_ACTIVITY_KINDS, OPEN_STAGES, QUICK_ADD_SOURCES, STAFF_CONTACT_KINDS, TAP_KINDS,
  enquiryFlags, inboxRank, normaliseStage, parseDbTime, phoneKey, suggestedNextStep, type ActivityKind, type EnquiryStage,
} from "@/lib/enquiry-crm";

type Body = Record<string, unknown>;
type Row = Record<string, unknown>;

const json = (data: unknown, status = 200) =>
  Response.json(data, { status, headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } });
const text = (value: unknown, max = 2000) => (typeof value === "string" ? value.trim().slice(0, max) : "");
const s = (value: unknown) => (value === null || value === undefined ? "" : String(value));
const dbTime = (date: Date | null) => (date ? date.toISOString().slice(0, 19).replace("T", " ") : null);
const staffKinds = STAFF_CONTACT_KINDS.map(kind => `'${kind}'`).join(",");
const openList = OPEN_STAGES.map(stage => `'${stage}'`).join(",");

/** The newest time the customer wrote: their own field, their last WhatsApp, or when the enquiry arrived. */
const LAST_CUSTOMER_SQL = `GREATEST(
  COALESCE(e.last_customer_message_at, e.created_at),
  COALESCE((SELECT MAX(m.received_at) FROM whatsapp_messages m WHERE m.enquiry_id=e.id), e.created_at))`;
// An enquiry you added yourself (quick add) starts answered, so it does not show as waiting on you.
const LAST_STAFF_SQL = `(SELECT MAX(a.created_at) FROM enquiry_activity a WHERE a.enquiry_id=e.id
  AND (a.kind IN (${staffKinds}) OR (a.kind='created' AND a.created_by IS NOT NULL)))`;

async function audit(user: StaffUser, request: Request, action: string, id: string, details: unknown = {}) {
  await execute(
    "INSERT INTO audit_logs (id,actor_id,action,entity_type,entity_id,details_json,ip_hash) VALUES (?,?,?,?,?,?,?)",
    [randomUUID(), user.id, action, "enquiry", id, JSON.stringify(details), requestIpHash(request)],
  );
}

/** Adds one timeline entry. Pass a connection to write inside an open transaction. */
export async function logEnquiryActivity(
  enquiryId: string, kind: ActivityKind, body: string, createdBy: string | null = null, mediaId: string | null = null, connection?: PoolConnection,
): Promise<void> {
  const sql = "INSERT INTO enquiry_activity (id,enquiry_id,kind,body,media_id,created_by) VALUES (?,?,?,?,?,?)";
  const values = [randomUUID(), enquiryId, kind, body.slice(0, 8000), mediaId, createdBy];
  if (connection) await executeOn(connection, sql, values);
  else await execute(sql, values);
}

type Decorated = Row & { status: string; age_days: number; score: number; rating: string; waiting_on_you: boolean; overdue: boolean };

function decorate(item: Row, now: Date): Decorated {
  const created = parseDbTime(item.created_at);
  const ageDays = created ? Math.max(0, Math.floor((now.getTime() - created.getTime()) / 86400000)) : 0;
  const lead = scoreLead({ service: s(item.service), area: s(item.area), phone: s(item.phone), email: s(item.email), details: s(item.details), preferredDate: item.preferred_date ? s(item.preferred_date) : null, ageDays });
  const flags = enquiryFlags({ status: item.status, lastCustomerAt: item.last_customer_at, lastStaffContactAt: item.last_staff_at, nextStepAt: item.next_step_at, now });
  return { ...item, status: normaliseStage(item.status) ?? s(item.status), age_days: ageDays, score: lead.score, rating: lead.rating, waiting_on_you: flags.waitingOnYou, overdue: flags.overdue };
}

async function inbox() {
  const now = new Date();
  // Every open enquiry is loaded (waiting and overdue only apply to these). Closed ones are limited to the recent ones.
  const selectColumns = `
    SELECT e.id,e.reference,e.customer_id,e.customer_name,e.phone,e.email,e.service,e.area,e.details,e.status,e.source,e.preferred_date,
           e.next_step,e.next_step_at,e.lost_reason,e.created_at,e.updated_at,
           ${LAST_CUSTOMER_SQL} AS last_customer_at,
           ${LAST_STAFF_SQL} AS last_staff_at,
           (SELECT COUNT(*) FROM whatsapp_messages m WHERE m.enquiry_id=e.id AND m.has_photo=1) AS photo_count
    FROM enquiries e`;
  const [openItems, recentItems, stageRows] = await Promise.all([
    rows(`${selectColumns} WHERE e.status IN (${openList},'Converted') ORDER BY e.created_at DESC`),
    rows(`${selectColumns} WHERE e.status NOT IN (${openList},'Converted') AND e.updated_at > DATE_SUB(UTC_TIMESTAMP(), INTERVAL 60 DAY) ORDER BY e.updated_at DESC LIMIT 400`),
    rows("SELECT status, COUNT(*) AS n FROM enquiries GROUP BY status"),
  ]);
  const decorated = [...openItems, ...recentItems].map(item => decorate(item as Row, now)).map((item): Decorated => ({ ...item, details: s(item.details).slice(0, 220) }));
  decorated.sort((a, b) => inboxRank(
    { waitingOnYou: a.waiting_on_you, overdue: a.overdue, score: OPEN_STAGES.includes(a.status as EnquiryStage) ? a.score : -1, createdAt: s(a.created_at) },
    { waitingOnYou: b.waiting_on_you, overdue: b.overdue, score: OPEN_STAGES.includes(b.status as EnquiryStage) ? b.score : -1, createdAt: s(b.created_at) },
  ));
  const counts: Record<string, number> = Object.fromEntries(ENQUIRY_STAGES.map(stage => [stage, 0]));
  for (const row of stageRows) if (String(row.status) in counts) counts[String(row.status)] = Number(row.n);
  return {
    items: decorated,
    counts,
    waiting_on_you: decorated.filter(item => item.waiting_on_you).length,
    overdue: decorated.filter(item => item.overdue).length,
    stages: ENQUIRY_STAGES,
    lost_reasons: LOST_REASONS,
  };
}

async function detail(id: string) {
  const enquiry = await row(`
    SELECT e.*, ${LAST_CUSTOMER_SQL} AS last_customer_at, ${LAST_STAFF_SQL} AS last_staff_at
    FROM enquiries e WHERE e.id=? LIMIT 1`, [id]);
  if (!enquiry) return null;
  const [activity, photos, quotes, customer] = await Promise.all([
    rows(`SELECT a.id,a.kind,a.body,a.media_id,a.created_at,COALESCE(u.name,'') AS created_by_name
          FROM enquiry_activity a LEFT JOIN staff_users u ON u.id=a.created_by
          WHERE a.enquiry_id=? ORDER BY a.created_at DESC, a.id LIMIT 300`, [id]),
    rows("SELECT media_id,received_at FROM whatsapp_messages WHERE enquiry_id=? AND media_id IS NOT NULL ORDER BY received_at", [id]),
    // This enquiry's own quotes first (made from it or shared against it), then the customer's other open quotes.
    rows(`SELECT DISTINCT d.id,d.reference,d.status,d.amount_cents,d.issue_date,
            (d.enquiry_id=? OR d.id IN (SELECT l.document_id FROM quote_public_links l WHERE l.enquiry_id=?)) AS this_enquiry
          FROM documents d
          WHERE d.kind='Quotation' AND (d.enquiry_id=? OR d.id IN (SELECT l.document_id FROM quote_public_links l WHERE l.enquiry_id=?)
             OR (? <> '' AND d.customer_id=? AND d.status IN ('Draft','Sent','Accepted')))
          ORDER BY this_enquiry DESC, d.created_at DESC LIMIT 20`, [id, id, id, id, s(enquiry.customer_id), s(enquiry.customer_id)]),
    enquiry.customer_id ? row("SELECT id,display_name,customer_type,primary_phone,primary_email,service_address FROM customers WHERE id=?", [enquiry.customer_id]) : Promise.resolve(null),
  ]);
  return {
    item: decorate(enquiry as Row, new Date()),
    activity,
    photos: photos.map(photo => ({ ...photo, url: "/api/admin/media/" + encodeURIComponent(s(photo.media_id)) + "/file" })),
    quotes,
    customer,
    stages: ENQUIRY_STAGES,
    lost_reasons: LOST_REASONS,
  };
}

function nextStepInput(input: Body): { text: string; at: string | null } | null {
  if (input.next_step === undefined && input.next_step_at === undefined) return null;
  const stepText = text(input.next_step, 200);
  const rawAt = input.next_step_at;
  let at: string | null = null;
  if (rawAt !== null && rawAt !== undefined && rawAt !== "") {
    const date = new Date(String(rawAt));
    if (Number.isNaN(date.getTime()) || date.getUTCFullYear() < 2000 || date.getUTCFullYear() > 2100) throw new Error("Enter a valid date and time for the next step.");
    at = dbTime(date);
  }
  return { text: stepText, at };
}

export async function changeEnquiryStage(id: string, input: Body, user: StaffUser, request: Request) {
  const stage = normaliseStage(input.status);
  if (!stage) throw new Error("Choose one of the pipeline stages.");
  const lostReason = stage === "Lost" ? text(input.lost_reason, 80) : "";
  if (stage === "Lost" && !(LOST_REASONS as readonly string[]).includes(lostReason)) throw new Error("Choose why the enquiry was lost.");
  const chosen = nextStepInput(input);
  const suggestion = suggestedNextStep(stage, new Date());
  const step = chosen ?? (suggestion ? { text: suggestion.text, at: dbTime(suggestion.dueAt) } : { text: "", at: null });
  const updated = await transaction(async connection => {
    const [found] = await executeOn(connection, "SELECT status FROM enquiries WHERE id=? FOR UPDATE", [id]);
    const before = (found as Row[])[0];
    if (!before) return null;
    await executeOn(connection, "UPDATE enquiries SET status=?,lost_reason=?,next_step=?,next_step_at=? WHERE id=?", [stage, lostReason, step.text, step.at, id]);
    const from = normaliseStage(before.status) ?? s(before.status);
    const note = text(input.note, 2000);
    await logEnquiryActivity(id, "stage_change", `${from} → ${stage}${lostReason ? " (" + lostReason + ")" : ""}${note ? "\n" + note : ""}`, user.id, null, connection);
    return true;
  });
  if (!updated) return null;
  await audit(user, request, "stage_change", id, { status: stage, lost_reason: lostReason });
  return detail(id);
}

async function setNextStep(id: string, input: Body, user: StaffUser, request: Request) {
  const step = nextStepInput(input);
  if (!step) throw new Error("Enter the next step.");
  const result = await execute("UPDATE enquiries SET next_step=?,next_step_at=? WHERE id=?", [step.text, step.at, id]);
  if (!result.affectedRows) return null;
  const when = step.at ? " by " + new Date(step.at.replace(" ", "T") + "Z").toLocaleString("en-ZA", { timeZone: "Africa/Johannesburg", dateStyle: "medium", timeStyle: "short" }) : "";
  await logEnquiryActivity(id, "next_step", step.text ? step.text + when : "Next step cleared", user.id);
  await audit(user, request, "next_step", id, step);
  return detail(id);
}

async function addActivity(id: string, input: Body, user: StaffUser) {
  const kind = text(input.kind, 30) as ActivityKind;
  const tap = (TAP_KINDS as readonly string[]).includes(kind);
  if (!tap && !MANUAL_ACTIVITY_KINDS.includes(kind)) throw new Error("Choose a note, call, WhatsApp or email entry.");
  const body = text(input.body, 4000);
  if (kind === "note" && body.length < 2) throw new Error("Write the note first.");
  const exists = await row("SELECT status FROM enquiries WHERE id=?", [id]);
  if (!exists) return null;
  await logEnquiryActivity(id, kind, body, user.id);
  // Your first contact moves a new enquiry on to Contacted.
  if (!tap && kind !== "note" && normaliseStage(exists.status) === "New") {
    const suggestion = suggestedNextStep("Contacted", new Date());
    await execute("UPDATE enquiries SET status='Contacted',next_step=?,next_step_at=? WHERE id=? AND status='New'", [suggestion?.text ?? "", dbTime(suggestion?.dueAt ?? null), id]);
    await logEnquiryActivity(id, "stage_change", "New → Contacted", user.id);
  }
  return detail(id);
}

async function quickAdd(input: Body, user: StaffUser, request: Request) {
  const name = text(input.customer_name, 160);
  const phone = text(input.phone, 40);
  const email = text(input.email, 254).toLowerCase();
  const service = text(input.service, 160);
  const area = text(input.area, 160);
  const details = text(input.details, 8000);
  const source = (QUICK_ADD_SOURCES as readonly string[]).includes(text(input.source, 20)) ? text(input.source, 20) : "phone";
  if (name.length < 2 || !service) throw new Error("Enter the customer's name and the service.");
  if (!phone && !email) throw new Error("Enter a phone number or email address.");
  if (phone && !phoneKey(phone)) throw new Error("Enter a full phone number, for example 063 000 0000.");
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Enter a valid email address.");
  const id = randomUUID();
  const reference = "NGS-" + new Date().toISOString().slice(0, 10).replace(/-/g, "") + "-" + id.slice(0, 6).toUpperCase();
  const suggestion = suggestedNextStep("New", new Date());
  await execute(
    "INSERT INTO enquiries (id,reference,customer_name,phone,email,service,area,details,status,source,next_step,next_step_at) VALUES (?,?,?,?,?,?,?,?,'New',?,?,?)",
    [id, reference, name, phone, email, service, area, details || "Added by hand", source, suggestion?.text ?? "", dbTime(suggestion?.dueAt ?? null)],
  );
  await logEnquiryActivity(id, "created", `Added by hand (${source})`, user.id);
  await audit(user, request, "create", id, { reference, source });
  return detail(id);
}

/** Unified communication inbox, built from the existing enquiry timeline and WhatsApp receipt log. */
async function communicationInbox() {
  const items = await rows(`
    SELECT * FROM (
      SELECT a.id, e.id AS enquiry_id, e.reference, e.customer_name, e.phone, e.email, e.service, e.status,
        CASE
          WHEN a.kind IN ('whatsapp_out','whatsapp_tap') THEN 'whatsapp'
          WHEN a.kind IN ('whatsapp_in') THEN 'whatsapp'
          WHEN a.kind IN ('email','email_tap') THEN 'email'
          WHEN a.kind IN ('call','call_tap') THEN 'call'
          WHEN a.kind='note' THEN 'note'
          ELSE 'activity'
        END AS channel,
        COALESCE(NULLIF(a.body,''), CONCAT('Recorded ', REPLACE(a.kind,'_',' '))) AS body,
        a.created_at AS occurred_at, COALESCE(u.name,'') AS staff_name,
        e.next_step, e.next_step_at, 'timeline' AS origin
      FROM enquiry_activity a
      INNER JOIN enquiries e ON e.id=a.enquiry_id
      LEFT JOIN staff_users u ON u.id=a.created_by
      UNION ALL
      SELECT CONCAT('wa-',m.message_key) AS id, e.id AS enquiry_id, e.reference, e.customer_name, e.phone, e.email, e.service, e.status,
        'whatsapp' AS channel,
        IF(m.has_photo=1,'Incoming WhatsApp message with photo received','Incoming WhatsApp message received') AS body,
        m.received_at AS occurred_at, 'Customer' AS staff_name,
        e.next_step, e.next_step_at, 'inbound' AS origin
      FROM whatsapp_messages m
      INNER JOIN enquiries e ON e.id=m.enquiry_id
    ) communication_events
    ORDER BY occurred_at DESC LIMIT 500
  `);
  const enquiries = await rows("SELECT id,reference,customer_name,phone,email,service,status FROM enquiries ORDER BY created_at DESC LIMIT 500");
  const summary = await row(`
    SELECT
      (SELECT COUNT(*) FROM enquiry_activity WHERE kind IN ('whatsapp_out','whatsapp_in','email','call')) AS logged,
      (SELECT COUNT(*) FROM whatsapp_messages) AS inbound_whatsapp,
      (SELECT COUNT(*) FROM enquiries WHERE status IN ('New','Contacted','Site visit','Quoted','On hold')) AS open_enquiries,
      (SELECT COUNT(*) FROM enquiries WHERE status IN ('New','Contacted','Site visit','Quoted','On hold') AND next_step_at IS NOT NULL AND next_step_at < UTC_TIMESTAMP()) AS overdue_followups
  `);
  return { items, summary, enquiries };
}

async function addCommunication(input: Body, user: StaffUser, request: Request) {
  const enquiryId = text(input.enquiry_id, 80);
  if (!/^[0-9a-f-]{36}$/i.test(enquiryId)) throw new Error("Choose a valid enquiry.");
  const channel = text(input.channel, 20);
  const kindByChannel: Record<string, ActivityKind> = { whatsapp: "whatsapp_out", email: "email", call: "call", note: "note" };
  const kind = kindByChannel[channel];
  if (!kind) throw new Error("Choose WhatsApp, email, call or note.");
  const body = text(input.body, 4000);
  if (body.length < 2) throw new Error("Add a short summary before saving the interaction.");
  if (!await row("SELECT id FROM enquiries WHERE id=?", [enquiryId])) return null;
  await logEnquiryActivity(enquiryId, kind, body, user.id);
  await audit(user, request, "communication_logged", enquiryId, { channel });
  return { saved: true };
}

/** Enquiry inbox and enquiry page endpoints. Returns null for anything it does not handle. */
export async function handleEnquiryCrm(request: Request, method: string, path: string[], input: Body, user: StaffUser): Promise<Response | null> {
  const [resource, id, action] = path;
  if (resource === "communications" && !id && method === "GET") return json(await communicationInbox());
  if (resource === "communications" && !id && method === "POST") { const saved = await addCommunication(input, user, request); return saved ? json(saved, 201) : json({ error: "Enquiry not found." }, 404); }
  if (resource !== "enquiries") return null;
  if (id === "inbox" && !action && method === "GET") return json(await inbox());
  if (id === "quick-add" && !action && method === "POST") return json(await quickAdd(input, user, request), 201);
  if (!id || id === "inbox" || id === "quick-add") return null;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  let result: unknown = undefined;
  if (action === "detail" && method === "GET") result = await detail(id);
  else if (action === "stage" && method === "PATCH") result = await changeEnquiryStage(id, input, user, request);
  else if (action === "next-step" && method === "PATCH") result = await setNextStep(id, input, user, request);
  else if (action === "activity" && method === "POST") result = await addActivity(id, input, user);
  else return null;
  return result ? json(result, method === "POST" ? 201 : 200) : json({ error: "Enquiry not found." }, 404);
}
