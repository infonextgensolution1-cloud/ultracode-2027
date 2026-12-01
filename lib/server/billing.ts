import "server-only";
import { randomUUID } from "node:crypto";
import type { PoolConnection } from "mysql2/promise";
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
  const deposit = existing.find(i => i.invoice_stage === "deposit" && i.status !== "Cancelled");
  const total = Number(quote.amount_cents), quoteVat = Number(quote.vat_cents);
  const amount = stage === "deposit" ? depositCents(total) : total - Number(deposit?.amount_cents ?? 0);
  if (amount <= 0) return null;
  const vat = stage === "deposit" ? Math.round(quoteVat * 0.7) : quoteVat - Number(deposit?.vat_cents ?? 0);
  const id = randomUUID();
  const reference = "INV-" + stamp() + "-" + id.slice(0, 6).toUpperCase();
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

/** Creates the job for an accepted quotation, carrying its internal costs. Returns the existing job if there is one. */
export async function ensureJob(connection: PoolConnection, quoteId: string, source: { service?: unknown; area?: unknown; details?: unknown }): Promise<{ id: string; reference: string }> {
  const [found] = await all(connection, "SELECT id,reference FROM jobs WHERE source_document_id=? LIMIT 1", [quoteId]);
  if (found) return { id: String(found.id), reference: String(found.reference) };
  const [quote] = await all(connection, "SELECT * FROM documents WHERE id=?", [quoteId]);
  const [costs] = await all(connection, "SELECT labour_cents FROM document_costs WHERE document_id=?", [quoteId]);
  const [materials] = await all(connection, "SELECT COALESCE(ROUND(SUM(quantity*unit_cost_cents)),0) AS total FROM document_materials WHERE document_id=?", [quoteId]);
  const id = randomUUID();
  const reference = "JOB-" + stamp() + "-" + id.slice(0, 6).toUpperCase();
  await executeOn(connection,
    "INSERT INTO jobs (id,reference,customer_id,source_document_id,customer_name,service,area,details,status,labour_cost_cents,material_cost_cents) VALUES (?,?,?,?,?,?,?,?,'New',?,?)",
    [id, reference, quote.customer_id, quoteId, quote.customer_name, source.service || "Property maintenance", source.area || "", source.details || quote.notes || "",
      Number(costs?.labour_cents ?? 0), Number(materials?.total ?? 0)]);
  return { id, reference };
}
