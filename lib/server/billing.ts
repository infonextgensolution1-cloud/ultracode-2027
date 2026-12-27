import "server-only";
import { randomUUID } from "node:crypto";
import type { PoolConnection } from "mysql2/promise";
import { invoiceReference, jobNumber } from "@/lib/naming";
import { executeOn } from "@/lib/server/db";

type Row = Record<string, unknown>;
const stamp = () => new Date().toISOString().slice(0, 10).replace(/-/g, "");
export const depositCents = (total: number) => Math.round(total * 0.7);

async function all(connection: PoolConnection, sql: string, values: unknown[]): Promise<Row[]> {
  const [result] = await executeOn(connection, sql, values);
  return result as Row[];
}

/**
 * Creates the draft 70% deposit or 30% balance invoice for an accepted quotation.
 * Returns the new reference, or null when nothing needs to be created. Safe to repeat.
 */
export async function createStageInvoice(connection: PoolConnection, quoteId: string, stage: "deposit" | "balance"): Promise<string | null> {
  const [quote] = await all(connection, "SELECT * FROM documents WHERE id=? AND kind='Quotation' FOR UPDATE", [quoteId]);
  if (!quote || quote.status !== "Accepted") return null;
  const existing = await all(connection, "SELECT invoice_stage,status,amount_cents,vat_cents FROM documents WHERE source_document_id=? AND kind='Invoice' FOR UPDATE", [quoteId]);
  // A full invoice already bills the whole quotation.
  if (existing.some(i => i.invoice_stage === "full" || i.invoice_stage === stage)) return null;
  const live = existing.filter(i => i.status !== "Cancelled");
  const deposit = live.find(i => i.invoice_stage === "deposit");
  const total = Number(quote.amount_cents), quoteVat = Number(quote.vat_cents);
  // Never bill past the quotation total: net off every invoice still standing, not just the deposit.
  // A deleted or missing deposit row must not re-open the full amount for billing a second time.
  const billed = live.reduce((sum, i) => sum + Number(i.amount_cents ?? 0), 0);
  const billedVat = live.reduce((sum, i) => sum + Number(i.vat_cents ?? 0), 0);
  const remaining = total - billed, remainingVat = Math.max(0, quoteVat - billedVat);
  const amount = stage === "deposit" ? Math.min(depositCents(total), remaining) : remaining;
  if (amount <= 0) return null;
  const vat = stage === "deposit" ? Math.min(Math.round(quoteVat * 0.7), remainingVat) : remainingVat;
  const id = randomUUID();
  const reference = invoiceReference(String(quote.reference), stage) ?? "INV-" + stamp() + "-" + id.slice(0, 6).toUpperCase();
  const label = stage === "deposit" ? "70% deposit" : deposit ? "Balance on completion" : "Amount due on completion";
  await executeOn(connection,
    "INSERT INTO documents (id,reference,customer_id,customer_name,kind,amount_cents,subtotal_cents,discount_cents,vat_enabled,vat_rate_basis_points,vat_cents,status,issue_date,due_date,notes,source_document_id,invoice_stage) VALUES (?,?,?,?,'Invoice',?,?,0,?,?,?,'Draft',UTC_DATE(),DATE_ADD(UTC_DATE(),INTERVAL 7 DAY),?,?,?)",
    [id, reference, quote.customer_id, quote.customer_name, amount, amount - vat, quote.vat_enabled, quote.vat_rate_basis_points, vat,
      "Quotation " + quote.reference + " total: R " + (total / 100).toFixed(2), quoteId, stage]);
  await executeOn(connection,
    "INSERT INTO document_lines (id,document_id,description,quantity,unit,unit_price_cents,line_total_cents,sort_order) VALUES (?,?,?,1,'item',?,?,0)",
    [randomUUID(), id, label + " for quotation " + quote.reference, amount - vat, amount - vat]);
  return reference;
}

/**
 * Turns an unsent, unpaid draft deposit invoice into an invoice for the whole quotation,
 * keeping its reference. Stage "full" stops a balance invoice being raised later.
 */
export async function billFullAmount(connection: PoolConnection, invoiceId: string): Promise<void> {
  // Lock the quotation before the invoice, in the same order as createStageInvoice.
  const [found] = await all(connection, "SELECT source_document_id FROM documents WHERE id=? AND kind='Invoice'", [invoiceId]);
  if (!found?.source_document_id) throw new Error("Invoice not found.");
  const quoteId = String(found.source_document_id);
  const [quote] = await all(connection, "SELECT * FROM documents WHERE id=? AND kind='Quotation' FOR UPDATE", [quoteId]);
  const invoices = await all(connection, "SELECT id,invoice_stage,status FROM documents WHERE source_document_id=? AND kind='Invoice' FOR UPDATE", [quoteId]);
  const invoice = invoices.find(i => i.id === invoiceId);
  if (!quote || !invoice || invoice.invoice_stage !== "deposit" || invoice.status !== "Draft") throw new Error("Only a draft deposit invoice can be changed to the full amount.");
  if (invoices.length > 1) throw new Error("This quotation has other invoices, so this one cannot bill the full amount.");
  const payments = await all(connection, "SELECT 1 FROM invoice_payments WHERE document_id=? LIMIT 1", [invoiceId]);
  if (payments.length) throw new Error("A payment is already recorded on this invoice.");
  await executeOn(connection,
    "UPDATE documents SET amount_cents=?,subtotal_cents=?,discount_cents=?,vat_enabled=?,vat_rate_basis_points=?,vat_cents=?,notes=?,invoice_stage='full' WHERE id=?",
    [quote.amount_cents, quote.subtotal_cents, quote.discount_cents, quote.vat_enabled, quote.vat_rate_basis_points, quote.vat_cents, quote.notes || "", invoiceId]);
  await executeOn(connection, "DELETE FROM document_lines WHERE document_id=?", [invoiceId]);
  await executeOn(connection,
    "INSERT INTO document_lines (id,document_id,description,quantity,unit,unit_price_cents,line_total_cents,sort_order) SELECT UUID(),?,description,quantity,unit,unit_price_cents,line_total_cents,sort_order FROM document_lines WHERE document_id=?",
    [invoiceId, quoteId]);
}

/** Creates the job for an accepted quotation, carrying its internal costs. Returns the existing job if there is one. */
export async function ensureJob(connection: PoolConnection, quoteId: string, source: { service?: unknown; area?: unknown; details?: unknown }): Promise<{ id: string; reference: string }> {
  const [found] = await all(connection, "SELECT id,reference FROM jobs WHERE source_document_id=? LIMIT 1", [quoteId]);
  if (found) return { id: String(found.id), reference: String(found.reference) };
  const [quote] = await all(connection, "SELECT * FROM documents WHERE id=?", [quoteId]);
  const [costs] = await all(connection, "SELECT labour_cents FROM document_costs WHERE document_id=?", [quoteId]);
  const [materials] = await all(connection, "SELECT COALESCE(ROUND(SUM(quantity*unit_cost_cents)),0) AS total FROM document_materials WHERE document_id=?", [quoteId]);
  const id = randomUUID();
  const shared = jobNumber(String(quote.reference));
  const reference = shared ? "NGMS-" + shared : "JOB-" + stamp() + "-" + id.slice(0, 6).toUpperCase();
  await executeOn(connection,
    "INSERT INTO jobs (id,reference,customer_id,source_document_id,customer_name,service,area,details,status,labour_cost_cents,material_cost_cents,enquiry_id,property_id) VALUES (?,?,?,?,?,?,?,?,'New',?,?,?,?)",
    [id, reference, quote.customer_id, quoteId, quote.customer_name, source.service || "Property maintenance", source.area || "", source.details || quote.notes || "",
      Number(costs?.labour_cents ?? 0), Number(materials?.total ?? 0), quote.enquiry_id ?? null, quote.property_id ?? null]);
  return { id, reference };
}
