/** Error carrying a short code that is safe to put in a web address. */
export class DriveError extends Error {
  readonly driveCode: string;
  constructor(driveCode: string, message: string) { super(message); this.name = "DriveError"; this.driveCode = driveCode; }
}

type NetworkCause = { code?: unknown; syscall?: unknown; errors?: unknown };

// Node reports every network problem as "fetch failed" and keeps the real reason in error.cause.
function causeOf(error: unknown): NetworkCause | null {
  if (!(error instanceof TypeError) || error.message !== "fetch failed") return null;
  return error.cause && typeof error.cause === "object" ? error.cause as NetworkCause : {};
}

const NEVER_CONNECTED = new Set(["ENOTFOUND", "EAI_AGAIN", "ECONNREFUSED", "ENETUNREACH", "EHOSTUNREACH", "UND_ERR_CONNECT_TIMEOUT"]);

/** True when no connection was opened, so Google cannot have acted on the request and repeating it is safe. */
export function neverConnected(error: unknown): boolean {
  const cause = causeOf(error);
  if (!cause) return false;
  return NEVER_CONNECTED.has(String(cause.code)) || (cause.code === "ETIMEDOUT" && (cause.syscall === "connect" || Array.isArray(cause.errors)));
}

/**
 * Letters, digits, "_" and "-" only. The host's firewall answers 403 when an address contains
 * certain phrases ("fetch failed" is one), so raw error text must never go in a redirect.
 */
export function driveErrorCode(error: unknown): string {
  const cause = causeOf(error);
  const code = cause ? "network-" + String(cause.code || "unknown") : error instanceof DriveError ? error.driveCode : "unknown";
  return code.replace(/[^A-Za-z0-9_-]/g, "").slice(0, 60) || "unknown";
}

/** What the File manager shows for a code from driveErrorCode. */
export function driveErrorText(code: string): string {
  const ref = ` (${code.replace(/[^A-Za-z0-9_-]/g, "").slice(0, 60) || "unknown"})`;
  if (code.startsWith("network-")) return "The website's server could not reach Google. Try Connect again in a few minutes. If it keeps failing, send HostAfrica this code" + ref + ".";
  if (code === "google-invalid_client") return "Google does not accept the website's Google keys. Check GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET on the server" + ref + ".";
  if (code === "google-redirect_uri_mismatch") return "This web address is not on the allowed list in Google Cloud. Add it under Authorised redirect URIs" + ref + ".";
  if (code === "google-invalid_grant") return "The Google sign-in expired or was already used. Try Connect again" + ref + ".";
  if (code === "no-long-sign-in") return "Google did not return a long-lived sign-in. Remove NextGen Solar Admin at myaccount.google.com/permissions and connect again.";
  if (code === "drive-403") return "Google Drive refused access. Check that the Google Drive API is switched on in Google Cloud and that the Drive box is ticked when you sign in" + ref + ".";
  return "Google Drive could not be connected. Try again, and pass on this code if it keeps failing" + ref + ".";
}
