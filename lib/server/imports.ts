import { fileMediaQuietly } from "@/lib/server/drive";
import "server-only";
import { createHash, randomUUID } from "node:crypto";
import type { StaffUser } from "@/lib/server/auth";
import { execute, executeOn, row, rows, transaction } from "@/lib/server/db";
import { readMediaBytes, removeMedia, saveMedia } from "@/lib/server/media";
import { text, type Body, type Result } from "@/lib/server/validate";
import { readPdf } from "@/lib/pdf-import/read";
import { defaultStatus, digitsOnly, importStatuses, reconciles, sanitize, type ImportData } from "@/lib/pdf-import/parse";

type Row = Record<string, unknown>;
const MAX_LIST = 200;

function parseData(value: unknown): ImportData {
  try { return sanitize(JSON.parse(String(value))); } catch { return sanitize({}); }
}
const cents = (rand: number) => Math.round(rand * 100);

/** The existing customer this PDF most likely belongs to: same phone, then email, then exact name. */
async function matchCustomer(data: ImportData): Promise<{ id: string; name: string } | null> {
  const tail = digitsOnly(data.phone).slice(-9);
  if (tail.length === 9) {
    const found = await row("SELECT id,display_name FROM customers WHERE RIGHT(REGEXP_REPLACE(primary_phone,'[^0-9]',''),9)=? LIMIT 1", [tail]);
    if (found) return { id: String(found.id), name: String(found.display_name) };
  }
  if (data.email) {
    const found = await row("SELECT id,display_name FROM customers WHERE primary_email=? LIMIT 1", [data.email]);
    if (found) return { id: String(found.id), name: String(found.display_name) };
  }
  if (data.customer_name.length >= 2) {
    const found = await row("SELECT id,display_name FROM customers WHERE display_name=? LIMIT 1", [data.customer_name]);
    if (found) return { id: String(found.id), name: String(found.display_name) };
  }
  return null;
}

/** Things already in the system that look like this PDF. `blocking` means approving would clash. */
async function duplicates(item: Row, data: ImportData): Promise<{ notes: string[]; blocking: boolean }> {
  const notes: string[] = [];
  let blocking = false;
  if (data.reference) {
    const same = await row("SELECT kind,customer_name FROM documents WHERE reference=? LIMIT 1", [data.reference]);
    if (same) { notes.push(`Reference ${data.reference} already exists (${String(same.kind).toLowerCase()} for ${same.customer_name}). Change the reference or skip this PDF.`); blocking = true; }
  }
  if (data.customer_name && data.issue_date && data.total > 0) {
    const like = await row("SELECT reference FROM documents WHERE kind=? AND customer_name=? AND issue_date=? AND amount_cents=? LIMIT 1", [data.kind, data.customer_name, data.issue_date, cents(data.total)]);
    if (like) notes.push(`Looks the same as ${like.reference}: same customer, date and amount.`);
  }
  const file = await row("SELECT original_name FROM import_items WHERE file_hash=? AND status='Imported' AND id<>? LIMIT 1", [item.file_hash, item.id]);
  if (file) notes.push(`This exact file was already imported (${file.original_name}).`);
  return { notes, blocking };
}

async function present(item: Row) {
  const data = parseData(item.data_json);
  const [dup, match] = await Promise.all([duplicates(item, data), item.status === "Review" ? matchCustomer(data) : Promise.resolve(null)]);
  return {
    id: item.id, original_name: item.original_name, status: item.status, method: item.method, confidence: item.confidence,
    data, warnings: item.warnings_json ? JSON.parse(String(item.warnings_json)) : [], error: item.error_text,
    duplicates: dup.notes, blocking: dup.blocking, match, balanced: reconciles(data),
    document_id: item.document_id, file_url: item.media_id ? "/api/admin/media/" + encodeURIComponent(String(item.media_id)) + "/file" : "",
  };
}

async function upload(request: Request, user: StaffUser): Promise<Result> {
  const form = await request.formData();
  const file = form.get("file");
  if (!(file instanceof File)) throw new Error("Attach a PDF using the file field.");
  if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) throw new Error(file.name + " is not a PDF.");
  const bytes = Buffer.from(await file.arrayBuffer());
  const pdf = new File([bytes], file.name, { type: "application/pdf" });
  const media = await saveMedia(pdf, user, "Imported documents");
  const read = await readPdf(bytes);
  read.data.status = defaultStatus(read.data);
  let batchId = text(form.get("batch_id"), 36);
  if (!batchId || !await row("SELECT id FROM import_batches WHERE id=?", [batchId])) {
    batchId = randomUUID();
    await execute("INSERT INTO import_batches (id,created_by) VALUES (?,?)", [batchId, user.id]);
  }
  const id = randomUUID();
  await execute(
    "INSERT INTO import_items (id,batch_id,original_name,file_hash,media_id,status,method,confidence,data_json,warnings_json) VALUES (?,?,?,?,?,'Review',?,?,?,?)",
    [id, batchId, file.name.slice(0, 240), createHash("sha256").update(bytes).digest("hex"), media.id, read.method, read.confidence, JSON.stringify(read.data), JSON.stringify(read.warnings)],
  );
  const item = await row("SELECT * FROM import_items WHERE id=?", [id]);
  return { data: { item: await present(item as Row), batch_id: batchId }, status: 201, audit: { action: "upload", type: "import", id } };
}

async function approve(id: string, user: StaffUser): Promise<Result> {
  const documentId = randomUUID();
  const reference = await transaction(async connection => {
    const [found] = await executeOn(connection, "SELECT * FROM import_items WHERE id=? FOR UPDATE", [id]);
    const item = (found as Row[])[0];
    if (!item) throw new Error("Import item not found.");
    if (item.status !== "Review") throw new Error("This PDF has already been dealt with.");
    const data = parseData(item.data_json);
    if (data.customer_name.length < 2) throw new Error("Enter the customer name.");
    if (!data.issue_date) throw new Error("Enter the date on the document.");
    if (!data.lines.length) throw new Error("Add at least one line item.");
    if (data.total <= 0) throw new Error("Enter the total.");
    if (!reconciles(data)) throw new Error("The line items, discount and VAT do not add up to the total. Fix the lines or the total.");
    const ref = data.reference || "IMP-" + data.issue_date.replace(/-/g, "") + "-" + documentId.slice(0, 6).toUpperCase();
    const [clash] = await executeOn(connection, "SELECT id FROM documents WHERE reference=? LIMIT 1", [ref]);
    if ((clash as Row[]).length) throw new Error(`Reference ${ref} already exists. Change the reference or skip this PDF.`);

    let customerId = data.customer_id || "";
    if (customerId) {
      const [exists] = await executeOn(connection, "SELECT id FROM customers WHERE id=?", [customerId]);
      if (!(exists as Row[]).length) customerId = "";
    }
    if (!customerId) customerId = (await matchCustomer(data))?.id ?? "";
    if (!customerId) {
      customerId = randomUUID();
      await executeOn(connection, "INSERT INTO customers (id,display_name,primary_phone,primary_email,service_address,notes) VALUES (?,?,?,?,?,?)",
        [customerId, data.customer_name, data.phone, data.email, data.address, "Added from imported old PDF " + item.original_name]);
    }
    const [customer] = await executeOn(connection, "SELECT display_name FROM customers WHERE id=?", [customerId]);
    const name = String((customer as Row[])[0].display_name);

    const status = importStatuses(data.kind).includes(data.status) ? data.status : defaultStatus(data);
    const subtotal = data.lines.reduce((sum, line) => sum + cents(line.total), 0);
    const notes = [data.notes, "Imported from old PDF: " + item.original_name].filter(Boolean).join("\n");
    await executeOn(connection,
      "INSERT INTO documents (id,reference,customer_id,customer_name,kind,amount_cents,subtotal_cents,discount_cents,vat_enabled,vat_rate_basis_points,vat_cents,status,issue_date,due_date,notes,created_at) VALUES (?,?,?,?,?,?,?,?,?,1500,?,?,?,?,?,?)",
      [documentId, ref, customerId, name, data.kind, cents(data.total), subtotal, cents(data.discount), data.vat > 0 ? 1 : 0, cents(data.vat), status,
        data.issue_date, data.due_date || null, notes, data.issue_date + " 12:00:00"]);
    for (const [index, line] of data.lines.entries()) {
      await executeOn(connection, "INSERT INTO document_lines (id,document_id,description,quantity,unit,unit_price_cents,line_total_cents,sort_order) VALUES (?,?,?,?,?,?,?,?)",
        [randomUUID(), documentId, line.description, line.quantity, line.unit, cents(line.unit_price), cents(line.total), index]);
    }
    // A paid old invoice gets one payment for the full amount so it does not show as owing. The date is the invoice date.
    if (data.kind === "Invoice" && status === "Paid") {
      await executeOn(connection, "INSERT INTO invoice_payments (id,document_id,amount_cents,method,paid_at,reference,notes,recorded_by) VALUES (?,?,?,?,?,?,?,?)",
        [randomUUID(), documentId, cents(data.total), "EFT", data.issue_date + " 12:00:00", "Imported", "Imported from old PDF; payment date is the invoice date.", user.id]);
    }
    await executeOn(connection, "UPDATE import_items SET status='Imported',document_id=? WHERE id=?", [documentId, id]);
    return ref;
  });
  const mediaRow = await row("SELECT media_id FROM import_items WHERE id=?", [id]);
  if (mediaRow?.media_id) await fileMediaQuietly(String(mediaRow.media_id));
  return { data: { imported: true, document_id: documentId, reference }, audit: { action: "import", type: "document", id: documentId } };
}

export async function handleImports(request: Request, method: string, id: string | undefined, action: string | undefined, input: Body, user: StaffUser): Promise<Result | null> {
  try {
    if (!id && method === "GET") {
      const status = new URL(request.url).searchParams.get("status") === "Imported" ? "Imported" : "Review";
      const items = await rows("SELECT * FROM import_items WHERE status=? ORDER BY created_at DESC LIMIT " + MAX_LIST, [status]);
      const counts = await rows("SELECT status,COUNT(*) AS total FROM import_items GROUP BY status");
      return { data: { items: await Promise.all(items.map(present)), counts: Object.fromEntries(counts.map(c => [c.status, c.total])) } };
    }
    if (!id && method === "POST") return await upload(request, user);
    if (!id) return null;
    const item = await row("SELECT * FROM import_items WHERE id=?", [id]);
    if (!item) return { data: { error: "Import item not found." }, status: 404 };
    if (!action && method === "PATCH") {
      if (item.status !== "Review") throw new Error("Only a PDF waiting for review can be edited.");
      const data = sanitize(input);
      await execute("UPDATE import_items SET data_json=? WHERE id=?", [JSON.stringify(data), id]);
      return { data: { item: await present({ ...item, data_json: JSON.stringify(data) }) } };
    }
    if (action === "approve" && method === "POST") return await approve(id, user);
    if (action === "skip" && method === "POST") {
      if (item.status !== "Review") throw new Error("Only a PDF waiting for review can be skipped.");
      await execute("UPDATE import_items SET status='Skipped' WHERE id=?", [id]);
      return { data: { skipped: true }, audit: { action: "skip", type: "import", id } };
    }
    if (action === "reread" && method === "POST") {
      if (item.status !== "Review") throw new Error("Only a PDF waiting for review can be read again.");
      const file = await readMediaBytes(String(item.media_id), false);
      if (!file) throw new Error("The stored PDF could not be found.");
      const read = await readPdf(file.bytes, true);
      read.data.status = defaultStatus(read.data);
      await execute("UPDATE import_items SET method=?,confidence=?,data_json=?,warnings_json=? WHERE id=?",
        [read.method, read.confidence, JSON.stringify(read.data), JSON.stringify(read.warnings), id]);
      return { data: { item: await present(await row("SELECT * FROM import_items WHERE id=?", [id]) as Row) } };
    }
    if (!action && method === "DELETE") {
      if (item.status === "Imported") throw new Error("An imported PDF belongs to a saved document and cannot be deleted here.");
      await execute("DELETE FROM import_items WHERE id=?", [id]);
      if (item.media_id) await removeMedia(String(item.media_id)).catch(() => undefined);
      return { data: { deleted: true }, audit: { action: "delete", type: "import", id } };
    }
    return null;
  } catch (error) {
    return { data: { error: (error as Error).message }, status: 400 };
  }
}
