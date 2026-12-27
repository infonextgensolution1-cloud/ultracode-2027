// Customer and property rules shared by the admin API and the customer screens.
// Pure functions only, so they can be unit tested without a database.

/** Last nine digits of a South African number (same rule as the enquiry inbox). Kept here so this file has no imports. */
function phoneKey(value: unknown): string {
  const digits = String(value ?? "").replace(/\D/g, "");
  return digits.length >= 9 ? digits.slice(-9) : "";
}

/** "Individual" is what older records were created with; it reads as a homeowner. */
export const CUSTOMER_TYPES = ["Homeowner", "Landlord", "Body corporate", "Managing agent", "Business", "Individual"] as const;
export const PROPERTY_TYPES = ["House", "Complex unit", "Whole complex", "Business"] as const;
export const CONTACT_ROLES = ["Owner", "Tenant", "Trustee", "Caretaker", "Accounts", "Managing agent", "Other"] as const;
export const CONTACT_CHANNELS = ["", "WhatsApp", "Call", "Email"] as const;

export function pickFrom<T extends string>(list: readonly T[], value: unknown, fallback: T): T {
  const text = String(value ?? "").trim();
  return (list as readonly string[]).includes(text) ? (text as T) : fallback;
}

/** Whole number in a range, or null when left empty. Throws on anything else. */
export function optionalCount(value: unknown, label: string, max = 100000): number | null {
  if (value === null || value === undefined || String(value).trim() === "") return null;
  const n = Number(value);
  if (!Number.isInteger(n) || n < 0 || n > max) throw new Error(`Enter ${label} as a whole number.`);
  return n;
}

export type MatchCandidate = { id: string; display_name: string; primary_phone: string; primary_email: string; contact_phones?: string; contact_emails?: string };
export type Match = MatchCandidate & { reason: "phone" | "email" | "phone and email" };

const lower = (value: unknown) => String(value ?? "").trim().toLowerCase();

/**
 * Customers that look like the same person as an enquiry: the same phone number (any format)
 * or the same email, on the customer or on one of their contacts. Phone matches come first.
 */
export function matchCustomers(phone: unknown, email: unknown, candidates: MatchCandidate[]): Match[] {
  const key = phoneKey(phone);
  const mail = lower(email);
  const matches: Match[] = [];
  for (const candidate of candidates) {
    const phones = [candidate.primary_phone, ...String(candidate.contact_phones ?? "").split("|")].map(phoneKey).filter(Boolean);
    const emails = [candidate.primary_email, ...String(candidate.contact_emails ?? "").split("|")].map(lower).filter(Boolean);
    const byPhone = key !== "" && phones.includes(key);
    const byEmail = mail !== "" && emails.includes(mail);
    if (byPhone || byEmail) matches.push({ ...candidate, reason: byPhone && byEmail ? "phone and email" : byPhone ? "phone" : "email" });
  }
  const rank = (m: Match) => (m.reason === "phone and email" ? 0 : m.reason === "phone" ? 1 : 2);
  return matches.sort((a, b) => rank(a) - rank(b));
}

/** A short line for a property in lists and pickers. */
export function propertyLine(p: { label?: unknown; address?: unknown; suburb?: unknown }): string {
  const label = String(p.label ?? "").trim();
  const address = String(p.address ?? "").trim();
  const suburb = String(p.suburb ?? "").trim();
  const place = [address && address !== label ? address : "", suburb].filter(Boolean).join(", ");
  return [label, place].filter(Boolean).join(" · ") || "Property with no address";
}
