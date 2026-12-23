import "server-only";
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { execute, row, rows } from "@/lib/server/db";
import { DriveError, driveErrorCode, driveErrorText, neverConnected } from "@/lib/drive-errors";
import { readMediaBytes } from "@/lib/server/media";
import { baseName, jobNumber, monthPath, serviceOf } from "@/lib/naming";

// Drive "drive.file" scope: the app only ever sees files and folders it created itself.
const SCOPE = "https://www.googleapis.com/auth/drive.file https://www.googleapis.com/auth/userinfo.email";
export const STEP_FOLDERS = [
  "01 Enquiries", "02 Quotations", "03 Invoices", "04 Jobs & Completion Reports",
  "05 Receipts & Expenses", "06 Photos", "07 Contracts & Other Documents",
] as const;
const ROOT_NAME = "NextGen Solar Files";
// Overridable only so the filing logic can be tested against a local stand-in for Google.
const TOKEN_URL = process.env.GOOGLE_TOKEN_URL || "https://oauth2.googleapis.com/token";
const API_ROOT = process.env.GOOGLE_API_ROOT || "https://www.googleapis.com";

export const driveConfigured = () => Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);

export function redirectUri(request: Request): string {
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host") || "";
  const proto = request.headers.get("x-forwarded-proto")?.split(",")[0] || "https";
  return `${proto}://${host}/api/admin/drive/callback`;
}

const key = () => createHash("sha256").update("ngms-drive:" + (process.env.GOOGLE_CLIENT_SECRET || "")).digest();
function encrypt(value: string): string {
  const iv = randomBytes(12), cipher = createCipheriv("aes-256-gcm", key(), iv);
  const body = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
  return [iv, cipher.getAuthTag(), body].map(b => b.toString("base64")).join(".");
}
function decrypt(value: string): string {
  const [iv, tag, body] = value.split(".").map(p => Buffer.from(p, "base64"));
  const decipher = createDecipheriv("aes-256-gcm", key(), iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(body), decipher.final()]).toString("utf8");
}

export function authUrl(request: Request, state: string): string {
  const params = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID || "", redirect_uri: redirectUri(request), response_type: "code",
    scope: SCOPE, access_type: "offline", prompt: "consent", state,
  });
  return "https://accounts.google.com/o/oauth2/v2/auth?" + params;
}

async function tokenRequest(body: Record<string, string>, attempts = 1): Promise<Record<string, string>> {
  let response: Response;
  for (let attempt = 1; ; attempt++) {
    try {
      response = await fetch(TOKEN_URL, {
        method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ client_id: process.env.GOOGLE_CLIENT_ID || "", client_secret: process.env.GOOGLE_CLIENT_SECRET || "", ...body }),
      });
      break;
    } catch (error) {
      // A sign-in code works once, so only repeat when Google was never reached.
      if (attempt >= attempts || !neverConnected(error)) throw error;
      await new Promise(resolve => setTimeout(resolve, 500 * attempt));
    }
  }
  const data = await response.json().catch(() => ({})) as Record<string, string>;
  if (!response.ok) throw new DriveError("google-" + (data.error || response.status), "Google refused the sign-in (" + (data.error_description || data.error || response.status) + ").");
  return data;
}

let cached: { token: string; expires: number } | null = null;
async function accessToken(): Promise<string> {
  if (cached && cached.expires > Date.now() + 60_000) return cached.token;
  const setting = await row("SELECT refresh_token_enc FROM drive_settings WHERE id=1");
  if (!setting) throw new Error("Google Drive is not connected yet.");
  const data = await tokenRequest({ grant_type: "refresh_token", refresh_token: decrypt(String(setting.refresh_token_enc)) });
  cached = { token: data.access_token, expires: Date.now() + Number(data.expires_in || 3000) * 1000 };
  return cached.token;
}

export async function api(path: string, init: RequestInit = {}, upload = false): Promise<Record<string, unknown>> {
  const base = upload ? API_ROOT + "/upload/drive/v3" : API_ROOT + "/drive/v3";
  const create = init.method === "POST";
  for (let attempt = 0; ; attempt++) {
    const pause = () => new Promise(resolve => setTimeout(resolve, 500 * 2 ** attempt));
    let response: Response;
    try {
      response = await fetch(base + path, { ...init, headers: { Authorization: "Bearer " + await accessToken(), ...(init.headers || {}) } });
    } catch (error) {
      if ((create && !neverConnected(error)) || attempt >= 3) throw error;
      await pause(); continue;
    }
    // A create is only repeated when Google refused it outright, so nothing is filed twice.
    if (attempt < 3 && (response.status === 429 || response.status === 503 || (!create && response.status >= 500))) { await pause(); continue; }
    const data = await response.json().catch(() => ({})) as Record<string, unknown>;
    if (!response.ok) throw new DriveError("drive-" + response.status, "Google Drive error: " + String((data.error as Record<string, unknown> | undefined)?.message || response.status));
    return data;
  }
}

export const clean = (name: string) => name.replace(/[\\/:*?"<>|\u0000-\u001f]/g, " ").replace(/\s+/g, " ").trim().slice(0, 120) || "Unnamed";

async function makeFolder(name: string, parent?: string): Promise<string> {
  const data = await api("/files?fields=id", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, mimeType: "application/vnd.google-apps.folder", ...(parent ? { parents: [parent] } : {}) }),
  });
  return String(data.id);
}

// Walks (and creates) ROOT / a / b / c, remembering every folder so Drive is only asked once.
export async function ensurePath(segments: string[]): Promise<{ folderId: string; text: string }> {
  const setting = await row("SELECT root_folder_id FROM drive_settings WHERE id=1");
  if (!setting) throw new Error("Google Drive is not connected yet.");
  let parent = String(setting.root_folder_id), text = ROOT_NAME;
  for (const raw of segments.map(clean)) {
    text += " / " + raw;
    const pathKey = createHash("sha256").update(text).digest("hex");
    const hit = await row("SELECT folder_id FROM drive_folders WHERE path_key=?", [pathKey]);
    if (hit) { parent = String(hit.folder_id); continue; }
    parent = await makeFolder(raw, parent);
    await execute("INSERT IGNORE INTO drive_folders (path_key,path_text,folder_id) VALUES (?,?,?)", [pathKey, text.slice(0, 600), parent]);
  }
  return { folderId: parent, text };
}

export async function completeConnection(code: string, redirect: string, userId: string): Promise<string> {
  const data = await tokenRequest({ grant_type: "authorization_code", code, redirect_uri: redirect }, 3);
  if (!data.refresh_token) throw new DriveError("no-long-sign-in", "Google did not return a long-lived sign-in. Remove NextGen Solar Admin at myaccount.google.com/permissions and connect again.");
  cached = { token: data.access_token, expires: Date.now() + Number(data.expires_in || 3000) * 1000 };
  const profile = await fetch(API_ROOT + "/oauth2/v2/userinfo", { headers: { Authorization: "Bearer " + data.access_token } })
    .then(r => r.json()).catch(() => ({})) as Record<string, string>;
  const old = await row("SELECT root_folder_id FROM drive_settings WHERE id=1");
  // Keep the existing root folder on a reconnect so nothing is filed twice.
  const root = old ? String(old.root_folder_id) : await makeFolder(ROOT_NAME);
  await execute(
    `INSERT INTO drive_settings (id,refresh_token_enc,account_email,root_folder_id,connected_by) VALUES (1,?,?,?,?)
     ON DUPLICATE KEY UPDATE refresh_token_enc=VALUES(refresh_token_enc),account_email=VALUES(account_email),root_folder_id=VALUES(root_folder_id),connected_by=VALUES(connected_by),connected_at=CURRENT_TIMESTAMP`,
    [encrypt(data.refresh_token), profile.email || "", root, userId]);
  if (!old) for (const step of STEP_FOLDERS) await ensurePath([step]);
  return profile.email || "";
}

export async function driveStatus() {
  const setting = await row("SELECT account_email,connected_at FROM drive_settings WHERE id=1");
  const counts = await rows("SELECT status,COUNT(*) AS total FROM drive_files GROUP BY status");
  const failed = await rows("SELECT f.media_id,f.error_text,m.original_name FROM drive_files f JOIN media_assets m ON m.id=f.media_id WHERE f.status='Failed' ORDER BY f.synced_at DESC LIMIT 20");
  return {
    configured: driveConfigured(), connected: Boolean(setting), account_email: setting?.account_email ?? "", connected_at: setting?.connected_at ?? null,
    counts: Object.fromEntries(counts.map(c => [String(c.status), Number(c.total)])), failed,
    unfiled: Number((await row("SELECT COUNT(*) AS n FROM media_assets m LEFT JOIN drive_files f ON f.media_id=m.id WHERE (f.id IS NULL OR f.status='Failed') AND NOT EXISTS (SELECT 1 FROM import_items i WHERE i.media_id=m.id AND i.status<>'Imported')"))?.n ?? 0),
  };
}

/** CLIENT / JOB folder shared by a job's quotation, invoices and photos. */
export function jobFolder(number: string, client: string, date: string, service: string): string[] {
  return ["04 Jobs & Completion Reports", client, baseName("NGMS-" + number, client, date, service)];
}

export const QUOTE_FOR_JOB = "SELECT d.reference,d.customer_name,d.issue_date,COALESCE((SELECT dl.description FROM document_lines dl WHERE dl.document_id=d.id ORDER BY dl.sort_order LIMIT 1),'') AS first_line FROM documents d WHERE d.id=?";

// Where a stored file belongs and what it is called.
async function placeForMedia(mediaId: string, original: string): Promise<{ folder: string[]; name: string; shortcut?: string[] }> {
  const doc = await row("SELECT d.kind,d.customer_name,COALESCE((SELECT dl.description FROM document_lines dl WHERE dl.document_id=d.id ORDER BY dl.sort_order LIMIT 1),'') AS first_line FROM import_items i JOIN documents d ON d.id=i.document_id WHERE i.media_id=? LIMIT 1", [mediaId]);
  if (doc) return { folder: [doc.kind === "Invoice" ? "03 Invoices" : "02 Quotations", String(doc.customer_name), serviceOf(String(doc.first_line))], name: original };
  const photo = await row("SELECT jp.id,jp.job_id,jp.stage,jp.created_at,j.customer_name,j.reference,j.service,j.source_document_id,j.created_at AS job_created FROM job_photos jp JOIN jobs j ON j.id=jp.job_id WHERE jp.media_id=? LIMIT 1", [mediaId]);
  if (photo) {
    const quote = photo.source_document_id ? await row(QUOTE_FOR_JOB, [photo.source_document_id]) : null;
    const number = quote ? jobNumber(String(quote.reference)) : null;
    const client = String(quote?.customer_name ?? photo.customer_name);
    const date = String(quote?.issue_date ?? photo.job_created).slice(0, 10);
    const service = quote ? serviceOf(String(quote.first_line)) : String(photo.service);
    const stage = String(photo.stage) === "before" ? "Before" : "After";
    const order = await row("SELECT COUNT(*) AS n FROM job_photos WHERE job_id=? AND stage=? AND (created_at<? OR (created_at=? AND id<=?))", [photo.job_id, photo.stage, photo.created_at, photo.created_at, photo.id]);
    const reference = number ? "NGMS-" + number : String(photo.reference);
    const extension = /\.[A-Za-z0-9]+$/.exec(original)?.[0].toLowerCase() ?? ".jpg";
    return {
      folder: number ? [...jobFolder(number, client, date, service), stage] : ["06 Photos", client, `${photo.reference} ${photo.service}`, stage],
      name: `${baseName(reference, client, date, service)}_${stage}-${String(order?.n ?? 1).padStart(2, "0")}${extension}`,
      shortcut: ["06 Photos", ...monthPath(String(photo.created_at))],
    };
  }
  const media = await row("SELECT category FROM media_assets WHERE id=?", [mediaId]);
  return { folder: ["07 Contracts & Other Documents", String(media?.category || "General")], name: original };
}

function multipart(meta: object, type: string, bytes: Buffer) {
  const boundary = "ngms" + randomBytes(8).toString("hex");
  const body = Buffer.concat([
    Buffer.from(`--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(meta)}\r\n--${boundary}\r\nContent-Type: ${type}\r\n\r\n`),
    bytes, Buffer.from(`\r\n--${boundary}--`),
  ]);
  return { headers: { "Content-Type": "multipart/related; boundary=" + boundary }, body: new Uint8Array(body) };
}

/** Creates the file, or updates it in place when it already has a Drive id (Drive keeps the earlier versions). */
export async function putFile(name: string, folderId: string, type: string, bytes: Buffer, existingId = ""): Promise<string> {
  const done = existingId
    ? await api("/files/" + encodeURIComponent(existingId) + "?uploadType=multipart&fields=id", { method: "PATCH", ...multipart({ name: clean(name) }, type, bytes) }, true)
    : await api("/files?uploadType=multipart&fields=id", { method: "POST", ...multipart({ name: clean(name), parents: [folderId] }, type, bytes) }, true);
  return String(done.id);
}

/** One shortcut per file, so the Year / Month view never holds a second copy. */
export async function ensureShortcut(targetId: string, name: string, segments: string[]): Promise<void> {
  if (await row("SELECT 1 AS x FROM drive_shortcuts WHERE target_file_id=?", [targetId])) return;
  const folder = await ensurePath(segments);
  const done = await api("/files?fields=id", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: clean(name), mimeType: "application/vnd.google-apps.shortcut", parents: [folder.folderId], shortcutDetails: { targetId } }),
  });
  await execute("INSERT IGNORE INTO drive_shortcuts (target_file_id,shortcut_id) VALUES (?,?)", [targetId, String(done.id)]);
}

export async function fileMedia(mediaId: string): Promise<{ ok: boolean; path?: string; error?: string }> {
  try {
    const existing = await row("SELECT status FROM drive_files WHERE media_id=?", [mediaId]);
    if (existing?.status === "Synced") return { ok: true };
    const file = await readMediaBytes(mediaId, false);
    if (!file) throw new Error("The stored file is missing.");
    const place = await placeForMedia(mediaId, file.filename);
    const folder = await ensurePath(place.folder);
    const driveId = await putFile(place.name, folder.folderId, file.type, file.bytes);
    await execute(
      `INSERT INTO drive_files (id,media_id,drive_file_id,drive_path,status,error_text) VALUES (UUID(),?,?,?,'Synced','')
       ON DUPLICATE KEY UPDATE drive_file_id=VALUES(drive_file_id),drive_path=VALUES(drive_path),status='Synced',error_text='',synced_at=CURRENT_TIMESTAMP`,
      [mediaId, driveId, folder.text]);
    // The upload is already recorded; a missing shortcut must not cause a second upload.
    if (place.shortcut) await ensureShortcut(driveId, place.name, place.shortcut).catch(error => console.error("Drive shortcut failed", error));
    return { ok: true, path: folder.text };
  } catch (error) {
    const code = driveErrorCode(error);
    const message = (code.startsWith("network-") ? driveErrorText(code) : error instanceof Error ? error.message : "Upload failed.").slice(0, 480);
    await execute(
      `INSERT INTO drive_files (id,media_id,status,error_text) VALUES (UUID(),?,'Failed',?)
       ON DUPLICATE KEY UPDATE status='Failed',error_text=VALUES(error_text),synced_at=CURRENT_TIMESTAMP`, [mediaId, message]).catch(() => undefined);
    return { ok: false, error: message };
  }
}

// Called after a save. Never throws: filing to Drive must not break the save that triggered it.
export async function fileMediaQuietly(mediaId: string): Promise<void> {
  try { if (driveConfigured() && await row("SELECT 1 AS x FROM drive_settings WHERE id=1")) await fileMedia(mediaId); } catch { /* recorded by fileMedia */ }
}

export async function fileAllPending(limit = 25): Promise<{ done: number; failed: number; remaining: number }> {
  const todo = await rows("SELECT m.id FROM media_assets m LEFT JOIN drive_files f ON f.media_id=m.id WHERE (f.id IS NULL OR f.status='Failed') AND NOT EXISTS (SELECT 1 FROM import_items i WHERE i.media_id=m.id AND i.status<>'Imported') ORDER BY m.created_at LIMIT " + Math.min(limit, 50));
  let done = 0, failed = 0;
  for (const item of todo) { (await fileMedia(String(item.id))).ok ? done++ : failed++; }
  return { done, failed, remaining: (await driveStatus()).unfiled };
}
