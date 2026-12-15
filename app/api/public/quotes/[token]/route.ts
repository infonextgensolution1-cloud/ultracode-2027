import { NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { executeOn, row, rows, transaction } from "@/lib/server/db";
import { assertSameOrigin } from "@/lib/server/auth";
import { createStageInvoice, ensureJob } from "@/lib/server/billing";
import { logEnquiryActivity } from "@/lib/server/enquiry-crm";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
type Context = { params: Promise<{ token: string }> };

function tokenHash(token: string): string {
  if (!/^[a-f0-9]{64}$/i.test(token)) throw new Error("This quotation link is invalid.");
  return createHash("sha256").update(token).digest("hex");
}

function buildOnlinePaymentUrl(reference: string, depositCents: number, customerName: string): string | null {
  const yocoBase = process.env.YOCO_PAYMENT_LINK_BASE?.trim();
  if (yocoBase) {
    const sep = yocoBase.includes("?") ? "&" : "?";
    return `${yocoBase}${sep}amount=${(depositCents / 100).toFixed(2)}&reference=${encodeURIComponent(reference)}`;
  }
  const pfId = process.env.PAYFAST_MERCHANT_ID?.trim();
  const pfKey = process.env.PAYFAST_MERCHANT_KEY?.trim();
  if (pfId && pfKey) {
    const params = new URLSearchParams({
      cmd: "_paynow",
      receiver: pfId,
      item_name: `NextGen Solar 70% Deposit (${reference})`,
      item_description: `70% booking deposit for ${customerName}`,
      amount: (depositCents / 100).toFixed(2),
    });
    return `https://www.payfast.co.za/eng/process?${params.toString()}`;
  }
  return null;
}

async function readDepositInvoice(quoteId: string, quoteRef: string, totalCents: number, customerName: string) {
  const inv = await row(
    "SELECT reference,amount_cents FROM documents WHERE kind='Invoice' AND source_document_id=? AND invoice_stage='deposit' LIMIT 1",
    [quoteId],
  ).catch(() => null);
  const depositCents = inv?.amount_cents ? Number(inv.amount_cents) : Math.round(totalCents * 0.7);
  const balanceCents = Math.max(0, totalCents - depositCents);
  const reference = String(inv?.reference || `${quoteRef}-DEP`);
  const bankAccount = process.env.NGMS_BANK_ACCOUNT?.trim() || "";
  return {
    reference,
    deposit_cents: depositCents,
    balance_cents: balanceCents,
    bank_account: bankAccount,
    online_payment_url: buildOnlinePaymentUrl(reference, depositCents, customerName),
  };
}

export async function GET(_request: Request, context: Context) {
  try {
    const { token } = await context.params;
    const link = await row(
      "SELECT l.document_id,l.enquiry_id,l.customer_id,l.decision,l.job_id,l.expires_at,l.used_at,d.reference,d.customer_name,d.kind,d.amount_cents,d.subtotal_cents,d.discount_cents,d.vat_enabled,d.vat_rate_basis_points,d.vat_cents,d.status,d.issue_date,d.notes,e.service,e.area FROM quote_public_links l JOIN documents d ON d.id=l.document_id LEFT JOIN enquiries e ON e.id=l.enquiry_id WHERE l.token_hash=? LIMIT 1",
      [tokenHash(token)],
    );
    if (!link || new Date(String(link.expires_at) + "Z").getTime() <= Date.now()) {
      return NextResponse.json({ error: "This quotation link is invalid or has expired." }, { status: 404 });
    }
    if (link.kind !== "Quotation") return NextResponse.json({ error: "This link is not a quotation." }, { status: 404 });
    const lines = await rows(
      "SELECT description,quantity,unit,unit_price_cents,line_total_cents FROM document_lines WHERE document_id=? ORDER BY sort_order",
      [link.document_id],
    );
    const depositInvoice =
      link.status === "Accepted" || link.decision === "Accepted"
        ? await readDepositInvoice(String(link.document_id), String(link.reference), Number(link.amount_cents), String(link.customer_name))
        : null;

    return NextResponse.json(
      {
        quote: {
          reference: link.reference,
          customer_name: link.customer_name,
          kind: "Quotation",
          amount_cents: Number(link.amount_cents),
          subtotal_cents: Number(link.subtotal_cents),
          discount_cents: Number(link.discount_cents),
          vat_enabled: Number(link.vat_enabled),
          vat_rate_basis_points: Number(link.vat_rate_basis_points),
          vat_cents: Number(link.vat_cents),
          status: link.status,
          issue_date: link.issue_date,
          service: link.service,
          area: link.area,
          decision: link.decision,
          job_id: link.job_id,
          used_at: link.used_at,
          notes: link.notes || "",
        },
        lines: lines.map((line) => ({
          ...line,
          quantity: Number(line.quantity),
          unit_price_cents: Number(line.unit_price_cents),
          line_total_cents: Number(line.line_total_cents),
        })),
        deposit_invoice: depositInvoice,
      },
      { headers: { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex, nofollow" } },
    );
  } catch {
    return NextResponse.json({ error: "This quotation link is invalid or has expired." }, { status: 404 });
  }
}

export async function POST(request: Request, context: Context) {
  try {
    assertSameOrigin(request);
    const { token } = await context.params;
    const hash = tokenHash(token);
    const input = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    const decision = input?.decision;
    if (decision !== "Accepted" && decision !== "Declined") {
      return NextResponse.json({ error: "Choose whether to accept or decline this quotation." }, { status: 400 });
    }

    const result = await transaction(async (connection) => {
      const [linkRows] = await executeOn(
        connection,
        "SELECT l.*,d.reference,d.customer_name,d.kind,d.status AS document_status,d.amount_cents,e.service,e.area,e.details FROM quote_public_links l JOIN documents d ON d.id=l.document_id LEFT JOIN enquiries e ON e.id=l.enquiry_id WHERE l.token_hash=? FOR UPDATE",
        [hash],
      );
      const link = (linkRows as Array<Record<string, unknown>>)[0];
      if (!link || new Date(String(link.expires_at) + "Z").getTime() <= Date.now()) {
        throw new Error("This quotation link is invalid or has expired.");
      }
      if (link.used_at || link.decision) throw new Error("A decision has already been recorded for this quotation.");
      if (link.kind !== "Quotation" || link.document_status !== "Sent") {
        throw new Error("This quotation is no longer awaiting a decision.");
      }

      let job: { id: string; reference: string } | null = null;
      if (decision === "Accepted") {
        await executeOn(connection, "UPDATE documents SET status='Accepted' WHERE id=?", [link.document_id]);
        job = await ensureJob(connection, String(link.document_id), link);
        await createStageInvoice(connection, String(link.document_id), "deposit");
        if (link.enquiry_id) {
          await executeOn(connection, "UPDATE enquiries SET status='Won',next_step='',next_step_at=NULL WHERE id=?", [link.enquiry_id]);
          await logEnquiryActivity(String(link.enquiry_id), "quote_decision", "Customer accepted the quote online. A job was created.", null, null, connection);
        }
      } else if (link.enquiry_id) {
        await executeOn(connection, "UPDATE documents SET status='Declined' WHERE id=?", [link.document_id]);
        await executeOn(connection, "UPDATE enquiries SET status='Lost',next_step='Ask why the quote was declined',next_step_at=NULL WHERE id=?", [link.enquiry_id]);
        await logEnquiryActivity(String(link.enquiry_id), "quote_decision", "Customer declined the quote online.", null, null, connection);
      } else {
        await executeOn(connection, "UPDATE documents SET status='Declined' WHERE id=?", [link.document_id]);
      }

      await executeOn(
        connection,
        "UPDATE quote_public_links SET decision=?,used_at=UTC_TIMESTAMP(),job_id=? WHERE token_hash=?",
        [decision, job?.id ?? null, hash],
      );
      return {
        saved: true,
        decision,
        document_id: String(link.document_id),
        customer_name: String(link.customer_name),
        amount_cents: Number(link.amount_cents),
        reference: String(link.reference),
        job_id: job?.id ?? null,
        job_reference: job?.reference ?? null,
      };
    });

    const depositInvoice =
      result.decision === "Accepted"
        ? await readDepositInvoice(result.document_id, result.reference, result.amount_cents, result.customer_name)
        : null;

    return NextResponse.json(
      {
        saved: result.saved,
        decision: result.decision,
        reference: result.reference,
        job_id: result.job_id,
        job_reference: result.job_reference,
        deposit_invoice: depositInvoice,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "The quotation decision could not be recorded.";
    return NextResponse.json({ error: message }, { status: message.includes("already") ? 409 : 400 });
  }
}
