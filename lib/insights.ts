// Pure business rules for the admin Command Centre. No database or framework imports, so they are unit tested.
export type AgeBucket = "Not due" | "1-30 days" | "31-60 days" | "61-90 days" | "90+ days";
export const AGE_BUCKETS: AgeBucket[] = ["Not due", "1-30 days", "31-60 days", "61-90 days", "90+ days"];

const DAY = 86400000;
/** Whole days from `from` to `to` (both YYYY-MM-DD, longer values are truncated). */
export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(to.slice(0, 10)) - Date.parse(from.slice(0, 10))) / DAY);
}

export function ageBucket(dueDate: string | null, today: string): AgeBucket {
  const late = dueDate ? daysBetween(dueDate, today) : 0;
  if (late <= 0) return "Not due";
  if (late <= 30) return "1-30 days";
  if (late <= 60) return "31-60 days";
  return late <= 90 ? "61-90 days" : "90+ days";
}

export type ReminderTone = "Friendly" | "Firm" | "Final notice";
export function reminderTone(daysLate: number): ReminderTone {
  if (daysLate > 30) return "Final notice";
  return daysLate > 7 ? "Firm" : "Friendly";
}

/** Quote follow-up rhythm: day 2, day 5, day 10. Returns the step that is due, or null. */
export function followUpStep(daysWaiting: number): "Day 2" | "Day 5" | "Day 10" | null {
  if (daysWaiting >= 10) return "Day 10";
  if (daysWaiting >= 5) return "Day 5";
  return daysWaiting >= 2 ? "Day 2" : null;
}

export type LeadInput = { service: string; area: string; phone: string; email: string; details: string; preferredDate: string | null; ageDays: number };
export type LeadScore = { score: number; rating: "Hot" | "Warm" | "Cold"; stale: boolean };
export function scoreLead(lead: LeadInput): LeadScore {
  let score = 0;
  if (lead.phone.replace(/\D/g, "").length >= 9) score += 25;
  if (lead.email.includes("@")) score += 10;
  if (/solar/i.test(lead.service)) score += 15;
  if (/strand|somerset|gordon/i.test(lead.area)) score += 15;
  if (lead.details.trim().length >= 60) score += 10;
  if (lead.preferredDate) score += 10;
  if (lead.ageDays <= 1) score += 15;
  else if (lead.ageDays <= 3) score += 8;
  return { score, rating: score >= 65 ? "Hot" : score >= 40 ? "Warm" : "Cold", stale: lead.ageDays >= 5 };
}

export type Slot = { id: string; start: string; end: string | null; who: string };
const time = (value: string) => Date.parse(value.replace(" ", "T") + (value.endsWith("Z") ? "" : "Z"));
/** IDs of bookings that overlap another booking for the same person. Unassigned bookings are ignored. */
export function findClashes(slots: Slot[]): Set<string> {
  const clashes = new Set<string>();
  const endOf = (s: Slot) => s.end ? time(s.end) : time(s.start) + 3600000;
  for (let i = 0; i < slots.length; i++) for (let j = i + 1; j < slots.length; j++) {
    const a = slots[i], b = slots[j];
    if (!a.who.trim() || a.who.trim().toLowerCase() !== b.who.trim().toLowerCase()) continue;
    if (time(a.start) < endOf(b) && time(b.start) < endOf(a)) { clashes.add(a.id); clashes.add(b.id); }
  }
  return clashes;
}

export type Contact = { id: string; name: string; phone: string; email: string };
export type DuplicateGroup = { reason: "Same phone" | "Same email" | "Same name"; items: Contact[] };
export function findDuplicates(customers: Contact[]): DuplicateGroup[] {
  const rules: [DuplicateGroup["reason"], (c: Contact) => string][] = [
    ["Same phone", c => { const d = c.phone.replace(/\D/g, ""); return d.length >= 9 ? d.slice(-9) : ""; }],
    ["Same email", c => c.email.trim().toLowerCase()],
    ["Same name", c => c.name.trim().toLowerCase().replace(/\s+/g, " ")],
  ];
  const seen = new Set<string>();
  const groups: DuplicateGroup[] = [];
  for (const [reason, keyOf] of rules) {
    const map = new Map<string, Contact[]>();
    for (const c of customers) { const key = keyOf(c); if (key) map.set(key, [...(map.get(key) ?? []), c]); }
    for (const items of map.values()) {
      const signature = items.map(i => i.id).sort().join();
      if (items.length > 1 && !seen.has(signature)) { seen.add(signature); groups.push({ reason, items }); }
    }
  }
  return groups;
}

/** The last `count` months ending at `today`, oldest first, as YYYY-MM. */
export function lastMonths(today: string, count: number): string[] {
  const year = Number(today.slice(0, 4)), month = Number(today.slice(5, 7)) - 1;
  return Array.from({ length: count }, (_, i) => new Date(Date.UTC(year, month - count + 1 + i, 1)).toISOString().slice(0, 7));
}

export function percent(part: number, whole: number): number {
  return whole > 0 ? Math.round(part / whole * 100) : 0;
}

/** CSV with protection against spreadsheet formula injection. */
export function toCsv(records: Record<string, unknown>[]): string {
  if (!records.length) return "";
  const headers = Object.keys(records[0]);
  const cell = (value: unknown) => {
    let s = value === null || value === undefined ? "" : String(value);
    if (typeof value !== "number" && /^[=+\-@\t\r]/.test(s) && !/^\+[\d ]+$/.test(s)) s = "'" + s;
    return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  };
  return [headers.join(","), ...records.map(r => headers.map(h => cell(r[h])).join(","))].join("\r\n") + "\r\n";
}
