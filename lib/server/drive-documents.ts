import "server-only";
import { execute, row, rows } from "@/lib/server/db";
import { driveConfigured, ensurePath, ensureShortcut, jobFolder, putFile, QUOTE_FOR_JOB } from "@/lib/server/drive";
import { buildDocumentPdf } from "@/lib/server/document-pdf";
import { baseName, jobNumber, monthPath, serviceOf } from "@/lib/naming";

export type FiledDocument = { name: string; bytes: Buffer; drive: "synced" | "failed" | "off"; error?: string };

// One run per document at a time, so a double tap cannot upload two copies.
const running = new Map<string, Promise<FiledDocument | null>>();

/** Builds the PDF and saves it to Drive. A Drive fault never blocks the download. */
export function fileDocument(id: string): Promise<FiledDocument | null> {
  const current = running.get(id);
  if (current) return current;
  const run = file(id).finally(() => running.delete(id));
  running.set(id, run);
  return run;
}

async function file(id: string): Promise<FiledDocument | null> {
  const doc = await row("SELECT * FROM documents WHERE id=?", [id]);
  if (!doc) return null;
  const lines = await rows("SELECT * FROM document_lines WHERE document_id=? ORDER BY sort_order,description", [id]);
  const invoice = doc.kind === "Invoice";
  const quote = await row(QUOTE_FOR_JOB, [invoice && doc.source_document_id ? doc.source_document_id : id]);
  const service = serviceOf(String(quote?.first_line ?? lines[0]?.description ?? ""));
  const date = String(doc.issue_date).slice(0, 10);
  const name = baseName(String(doc.reference), String(doc.customer_name), date, service) + ".pdf";
  const bytes = await buildDocumentPdf(doc, lines);
  if (!driveConfigured() || !await row("SELECT 1 AS x FROM drive_settings WHERE id=1")) return { name, bytes, drive: "off" };
  try {
    const number = jobNumber(String(quote?.reference ?? doc.reference)) ?? jobNumber(String(doc.reference));
    const segments = number
      ? [...jobFolder(number, String(quote?.customer_name ?? doc.customer_name), String(quote?.issue_date ?? date), service), invoice ? "Invoice" : "Quote"]
      : [invoice ? "03 Invoices" : "02 Quotations", String(doc.customer_name), service];
    const folder = await ensurePath(segments);
    const saved = await row("SELECT drive_file_id FROM drive_documents WHERE document_id=?", [id]);
    const driveId = await putFile(name, folder.folderId, "application/pdf", bytes, String(saved?.drive_file_id ?? ""));
    await execute(
      `INSERT INTO drive_documents (document_id,drive_file_id,drive_path,status,error_text) VALUES (?,?,?,'Synced','')
       ON DUPLICATE KEY UPDATE drive_file_id=VALUES(drive_file_id),drive_path=VALUES(drive_path),status='Synced',error_text='',synced_at=CURRENT_TIMESTAMP`,
      [id, driveId, folder.text]);
    await ensureShortcut(driveId, name, [invoice ? "03 Invoices" : "02 Quotations", ...monthPath(date)]);
    return { name, bytes, drive: "synced" };
  } catch (error) {
    const message = (error instanceof Error ? error.message : "Upload failed.").slice(0, 480);
    await execute(
      `INSERT INTO drive_documents (document_id,status,error_text) VALUES (?,'Failed',?)
       ON DUPLICATE KEY UPDATE status='Failed',error_text=VALUES(error_text),synced_at=CURRENT_TIMESTAMP`, [id, message]);
    return { name, bytes, drive: "failed", error: message };
  }
}
