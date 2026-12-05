// First-party website event counting. Pure helpers only (no database, no request access),
// so they can be unit tested. Stores no cookies, no IP addresses and no personal details.

export const SITE_EVENT_NAMES = ["page_view", "whatsapp_click", "call_click"] as const;
export type SiteEventName = (typeof SITE_EVENT_NAMES)[number];
export const SITE_DEVICES = ["mobile", "desktop"] as const;
export type SiteDevice = (typeof SITE_DEVICES)[number];

export type ParsedSiteEvent = {
  event: SiteEventName;
  path: string;
  source: string;
  device: SiteDevice;
};

// Keep only same-site paths. Drops query strings and fragments so no personal
// values carried in a URL are stored.
export function sanitisePath(raw: unknown): string {
  if (typeof raw !== "string") return "/";
  const path = raw.split(/[?#]/)[0].trim();
  if (!path.startsWith("/") || path.startsWith("//")) return "/";
  if (!/^[\x21-\x7e]+$/.test(path)) return "/";
  return path.slice(0, 200);
}

// Same slug rules as the enquiry route, so sources line up across reports.
export function sanitiseSource(raw: unknown): string {
  if (typeof raw !== "string") return "website";
  const slug = raw.trim().toLowerCase().replace(/[^a-z0-9:_/-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40);
  return slug || "website";
}

export function parseSiteEvent(body: unknown): ParsedSiteEvent | null {
  if (!body || typeof body !== "object") return null;
  const record = body as Record<string, unknown>;
  const event = SITE_EVENT_NAMES.find(name => name === record.event);
  if (!event) return null;
  const device: SiteDevice = record.device === "mobile" ? "mobile" : "desktop";
  return { event, path: sanitisePath(record.path), source: sanitiseSource(record.source), device };
}
