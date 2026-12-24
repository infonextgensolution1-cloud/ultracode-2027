"use client";

export type Enquiry = {
  id: string; reference: string; customer_id: string | null; customer_name: string; phone: string; email: string;
  service: string; area: string; details: string; status: string; source: string; preferred_date: string | null;
  next_step: string; next_step_at: string | null; lost_reason: string; created_at: string;
  last_customer_at: string | null; last_staff_at: string | null; photo_count?: number;
  age_days: number; score: number; rating: string; waiting_on_you: boolean; overdue: boolean;
};

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch("/api/admin/" + path, {
    cache: "no-store",
    ...init,
    headers: init?.body ? { "Content-Type": "application/json", ...(init.headers ?? {}) } : init?.headers,
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new Error(data?.error || "The request could not be completed.");
  return data as T;
}

/** Records a call or WhatsApp tap on the timeline without holding up the link. */
export function logContact(id: string, kind: "call_tap" | "whatsapp_tap" | "email_tap", body: string) {
  fetch("/api/admin/enquiries/" + encodeURIComponent(id) + "/activity", {
    method: "POST", keepalive: true, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind, body }),
  }).catch(() => undefined);
}

const toDate = (value: unknown) => {
  if (!value) return null;
  const text = String(value);
  const date = new Date(text.includes("T") ? text : text.replace(" ", "T") + "Z");
  return Number.isNaN(date.getTime()) ? null : date;
};

export function saDateTime(value: unknown): string {
  const date = toDate(value);
  return date ? date.toLocaleString("en-ZA", { timeZone: "Africa/Johannesburg", dateStyle: "medium", timeStyle: "short" }) : "—";
}

/** "in 2 h", "3 d ago" for next-step dates and ages. */
export function relative(value: unknown, now = Date.now()): string {
  const date = toDate(value);
  if (!date) return "";
  const minutes = Math.round((date.getTime() - now) / 60000);
  const size = Math.abs(minutes);
  const unit = size < 60 ? `${size} min` : size < 48 * 60 ? `${Math.round(size / 60)} h` : `${Math.round(size / 1440)} d`;
  return minutes >= 0 ? `in ${unit}` : `${unit} ago`;
}

/** Value for a datetime-local input, in South African time. */
export function toLocalInput(value: unknown): string {
  const date = toDate(value);
  if (!date) return "";
  const sa = new Date(date.getTime() + 2 * 3600000);
  return sa.toISOString().slice(0, 16);
}

/** Reads a datetime-local value as South African time (UTC+2, no daylight saving). */
export function fromLocalInput(value: string): string | null {
  if (!value) return null;
  const date = new Date(value + ":00+02:00");
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

export function telUrl(phone: unknown): string {
  return "tel:" + String(phone ?? "").replace(/[^\d+]/g, "");
}

export const stageClass = (stage: string) => "crm-stage crm-stage-" + stage.toLowerCase().replace(/\s+/g, "-");

export const SOURCE_LABELS: Record<string, string> = {
  website: "Website", whatsapp: "WhatsApp", admin: "Added by hand", phone: "Phone call", "walk-in": "Walk-in", email: "Email", referral: "Referral",
};
export const sourceLabel = (source: string) => SOURCE_LABELS[source] ?? (source.includes(":") ? "Campaign" : source || "Website");
