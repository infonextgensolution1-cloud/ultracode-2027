// Enquiry pipeline rules shared by the admin API and the inbox screens.
// Pure functions only, so they can be unit tested without a database.

export const ENQUIRY_STAGES = ["New", "Contacted", "Site visit", "Quoted", "Won", "Lost", "On hold"] as const;
export type EnquiryStage = (typeof ENQUIRY_STAGES)[number];

/** Stages that still need work. Won and Lost are closed. */
export const OPEN_STAGES: EnquiryStage[] = ["New", "Contacted", "Site visit", "Quoted", "On hold"];

/** Older records used these names before the pipeline had seven stages. */
const LEGACY_STAGES: Record<string, EnquiryStage> = { Converted: "Won", Closed: "Lost" };

export const LOST_REASONS = [
  "Price",
  "Went with someone else",
  "No reply after 3 follow-ups",
  "Outside service area",
  "Not a job we do",
  "Customer postponed",
] as const;

/** Timeline entries. The first group are things you did; the rest come from the customer or the system. */
export const STAFF_CONTACT_KINDS = ["call", "whatsapp_out", "email", "stage_change", "quote_sent"] as const;
/** Tapping Call, WhatsApp or Email is logged, but only a reply you record counts as contact. */
export const TAP_KINDS = ["call_tap", "whatsapp_tap", "email_tap"] as const;
export const ACTIVITY_KINDS = [...STAFF_CONTACT_KINDS, ...TAP_KINDS, "note", "next_step", "whatsapp_in", "auto_reply", "quote_decision", "created"] as const;
export type ActivityKind = (typeof ACTIVITY_KINDS)[number];
/** Kinds a person can add by hand from the enquiry page. */
export const MANUAL_ACTIVITY_KINDS: ActivityKind[] = ["note", "call", "whatsapp_out", "email"];

export const QUICK_ADD_SOURCES = ["phone", "walk-in", "email", "referral"] as const;

export function normaliseStage(value: unknown): EnquiryStage | null {
  const text = String(value ?? "").trim();
  if ((ENQUIRY_STAGES as readonly string[]).includes(text)) return text as EnquiryStage;
  return LEGACY_STAGES[text] ?? null;
}

export function isOpenStage(value: unknown): boolean {
  const stage = normaliseStage(value);
  return stage !== null && OPEN_STAGES.includes(stage);
}

const HOUR = 3600_000;
const DAY = 24 * HOUR;

/** The next step the app suggests when an enquiry enters a stage. Null means you choose it. */
export function suggestedNextStep(stage: EnquiryStage, now: Date): { text: string; dueAt: Date | null } | null {
  switch (stage) {
    case "New": return { text: "Reply to the customer", dueAt: new Date(now.getTime() + 2 * HOUR) };
    case "Contacted": return { text: "Book a site visit or send a quote", dueAt: new Date(now.getTime() + 2 * DAY) };
    case "Site visit": return { text: "Do the site visit, then quote", dueAt: null };
    case "Quoted": return { text: "Follow up on the quote", dueAt: new Date(now.getTime() + 2 * DAY) };
    case "On hold": return { text: "Check if the job is going ahead", dueAt: null };
    default: return null;
  }
}

/** Parses a database DATETIME (UTC, "YYYY-MM-DD HH:MM:SS") or ISO string. */
export function parseDbTime(value: unknown): Date | null {
  if (value === null || value === undefined || value === "") return null;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
  const text = String(value);
  const iso = text.includes("T") ? text : text.replace(" ", "T") + (/[zZ]|[+-]\d\d:?\d\d$/.test(text) ? "" : "Z");
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? null : date;
}

export type FlagInput = {
  status: unknown;
  lastCustomerAt: unknown;
  lastStaffContactAt: unknown;
  nextStepAt: unknown;
  now: Date;
};

/**
 * Waiting on you: the customer wrote last and has had no answer.
 * Overdue: the next-step date has passed.
 * Both apply only to open enquiries.
 */
export function enquiryFlags({ status, lastCustomerAt, lastStaffContactAt, nextStepAt, now }: FlagInput): { waitingOnYou: boolean; overdue: boolean } {
  if (!isOpenStage(status)) return { waitingOnYou: false, overdue: false };
  const customer = parseDbTime(lastCustomerAt);
  const staff = parseDbTime(lastStaffContactAt);
  const due = parseDbTime(nextStepAt);
  const onHold = normaliseStage(status) === "On hold";
  const waitingOnYou = !onHold && customer !== null && (staff === null || customer.getTime() > staff.getTime());
  const overdue = due !== null && due.getTime() < now.getTime();
  return { waitingOnYou, overdue };
}

/** Inbox order: waiting on you, then overdue, then by score, then newest. */
export function inboxRank(a: { waitingOnYou: boolean; overdue: boolean; score: number; createdAt: string }, b: typeof a): number {
  if (a.waitingOnYou !== b.waitingOnYou) return a.waitingOnYou ? -1 : 1;
  if (a.overdue !== b.overdue) return a.overdue ? -1 : 1;
  if (a.score !== b.score) return b.score - a.score;
  return String(b.createdAt).localeCompare(String(a.createdAt));
}

/** Last nine digits of a South African number, for matching "063 ..." with "+27 63 ...". */
export function phoneKey(value: unknown): string {
  const digits = String(value ?? "").replace(/\D/g, "");
  return digits.length >= 9 ? digits.slice(-9) : "";
}

/** "Reply to the customer" plus a short first message for WhatsApp. */
export function firstReplyMessage(name: unknown, service: unknown): string {
  const first = String(name ?? "").trim().split(/\s+/)[0] || "there";
  const job = String(service ?? "").trim().toLowerCase() || "job";
  return `Hi ${first}, thanks for your ${job} enquiry with NextGen Solar. When would suit you for a quick chat or a site visit?\n\nNextGen Solar\n063 138 7945`;
}

export function activityLabel(kind: unknown): string {
  switch (String(kind)) {
    case "call": return "Call";
    case "call_tap": return "Call button tapped";
    case "whatsapp_tap": return "WhatsApp opened";
    case "email_tap": return "Email opened";
    case "whatsapp_out": return "WhatsApp to customer";
    case "whatsapp_in": return "WhatsApp from customer";
    case "auto_reply": return "Automatic WhatsApp reply";
    case "email": return "Email";
    case "stage_change": return "Stage changed";
    case "next_step": return "Next step set";
    case "quote_sent": return "Quote sent";
    case "quote_decision": return "Customer decision";
    case "created": return "Enquiry received";
    default: return "Note";
  }
}
