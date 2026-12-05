"use client";

import { useEffect, useState } from "react";
import "./quoting.css";
import {
  readPublicQuotation,
  submitPublicQuotationDecision,
  type PublicDepositInvoice,
  type PublicQuotationResponse,
} from "@/lib/admin-api";

function money(cents: unknown): string {
  const value = typeof cents === "number" ? cents : Number(cents ?? 0);
  return new Intl.NumberFormat("en-ZA", { style: "currency", currency: "ZAR" }).format(value / 100);
}

function dateLabel(value: string | null | undefined): string {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString("en-ZA", { day: "numeric", month: "long", year: "numeric" });
}

export default function QuotePublicDecisionClient({ token }: { token: string }) {
  const [result, setResult] = useState<PublicQuotationResponse | null>(null);
  const [depositInv, setDepositInv] = useState<PublicDepositInvoice | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [copied, setCopied] = useState(false);
  const [decision, setDecision] = useState<"Accepted" | "Declined" | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    readPublicQuotation(token, controller.signal)
      .then((value) => {
        if (!controller.signal.aborted) {
          setResult(value);
          if (value.deposit_invoice) setDepositInv(value.deposit_invoice);
        }
      })
      .catch((e) => {
        if (!controller.signal.aborted) setError(e instanceof Error ? e.message : "This quotation link is unavailable.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [token]);

  async function decide(next: "Accepted" | "Declined") {
    if (!result || result.quote.status !== "Sent" || result.quote.used_at || submitting) return;
    setSubmitting(true);
    setError("");
    setMessage("");
    try {
      const response = await submitPublicQuotationDecision(token, next);
      setDecision(next);
      if (response.deposit_invoice) setDepositInv(response.deposit_invoice);
      setMessage(
        response.decision === "Accepted"
          ? response.job_id
            ? `Thank you — your quotation is accepted and Job ${response.job_reference ?? ""} is booked! Your 70% deposit invoice is ready below to confirm your slot.`
            : "Thank you. Your acceptance has been recorded. NextGen Solar can now arrange the next steps."
          : "Your response has been recorded. Contact NextGen Solar if you would like to discuss changes.",
      );
      setResult((current) =>
        current
          ? {
              ...current,
              quote: {
                ...current.quote,
                status: response.decision,
                decision: response.decision as "Accepted" | "Declined",
                job_id: response.job_id ?? null,
                used_at: new Date().toISOString(),
              },
              deposit_invoice: response.deposit_invoice ?? current.deposit_invoice,
            }
          : current,
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Your response could not be saved. Please contact NextGen Solar.");
    } finally {
      setSubmitting(false);
    }
  }

  function copyPaymentDetails(inv: PublicDepositInvoice) {
    const txt = [
      `NextGen Solar — 70% Deposit Invoice`,
      `Reference: ${inv.reference}`,
      `70% Deposit Due: ${money(inv.deposit_cents)}`,
      inv.bank_account ? `Banking Details: ${inv.bank_account}` : "",
    ]
      .filter(Boolean)
      .join("\n");
    navigator.clipboard.writeText(txt).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  const quote = result?.quote;
  const canDecide = Boolean(quote && quote.status === "Sent" && !quote.used_at && !decision);

  return (
    <section className="page-section">
      <div className="container">
        <div className="prose-panel max-w-4xl mx-auto">
          {loading ? (
            <div role="status">
              <p className="eyebrow">NEXTGEN SOLAR / SECURE QUOTATION</p>
              <h2>LOADING YOUR QUOTATION…</h2>
              <p>Please wait while the secure link is checked.</p>
            </div>
          ) : error && !result ? (
            <div role="alert">
              <p className="eyebrow">NEXTGEN SOLAR / QUOTATION</p>
              <h2>THIS QUOTATION LINK IS UNAVAILABLE.</h2>
              <p>{error}</p>
              <p>Contact NextGen Solar to request a fresh quotation link.</p>
            </div>
          ) : (
            quote && (
              <>
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-darkgrey pb-5">
                  <div>
                    <p className="eyebrow">NEXTGEN SOLAR / CUSTOMER QUOTATION</p>
                    <h2 className="text-2xl sm:text-3xl">{quote.reference}</h2>
                    <p className="mt-2">
                      Prepared for <strong>{quote.customer_name}</strong>
                      {quote.area ? ` · ${quote.area}` : ""}
                    </p>
                  </div>
                  <div className="text-sm text-mist">
                    <p>Issued: {dateLabel(quote.issue_date)}</p>
                    <p>
                      Status: <strong className="text-paper">{decision || quote.status}</strong>
                    </p>
                  </div>
                </div>

                {quote.notes && <p className="mt-4 text-sm text-mist whitespace-pre-line">{quote.notes}</p>}

                <div className="mt-6 overflow-x-auto">
                  <table className="w-full border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-b border-darkgrey text-xs uppercase text-mist">
                        <th className="py-2 pr-3">Description</th>
                        <th className="py-2 px-3">Qty</th>
                        <th className="py-2 px-3">Unit</th>
                        <th className="py-2 pl-3 text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      {result.lines.map((line, idx) => (
                        <tr key={idx} className="border-b border-darkgrey/60">
                          <td className="py-3 pr-3">{line.description}</td>
                          <td className="py-3 px-3">{line.quantity}</td>
                          <td className="py-3 px-3">{line.unit || "item"}</td>
                          <td className="py-3 pl-3 text-right font-semibold">{money(line.line_total_cents)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="ml-auto mt-5 max-w-sm space-y-2 text-sm">
                  <div className="flex justify-between gap-4">
                    <span>Subtotal</span>
                    <strong>{money(quote.subtotal_cents)}</strong>
                  </div>
                  {quote.discount_cents > 0 && (
                    <div className="flex justify-between gap-4">
                      <span>Discount</span>
                      <strong>−{money(quote.discount_cents)}</strong>
                    </div>
                  )}
                  {quote.vat_enabled === 1 && (
                    <div className="flex justify-between gap-4">
                      <span>VAT ({(quote.vat_rate_basis_points / 100).toFixed(2)}%)</span>
                      <strong>{money(quote.vat_cents)}</strong>
                    </div>
                  )}
                  <div className="flex justify-between gap-4 border-t border-darkgrey pt-3 text-lg">
                    <span>Total</span>
                    <strong>{money(quote.amount_cents)}</strong>
                  </div>
                  <div className="flex justify-between gap-4">
                    <span>70% deposit</span>
                    <strong>{money(Math.round(quote.amount_cents * 0.7))}</strong>
                  </div>
                  <div className="flex justify-between gap-4">
                    <span>30% on completion</span>
                    <strong>{money(quote.amount_cents - Math.round(quote.amount_cents * 0.7))}</strong>
                  </div>
                </div>

                <div className="mt-5 quote-noprint">
                  <button type="button" className="button button-small button-outline button-dark-outline" onClick={() => window.print()}>
                    Save as PDF
                  </button>
                </div>

                {error && (
                  <p className="mt-5 text-orange" role="alert">
                    {error}
                  </p>
                )}
                {message && (
                  <div className="mt-5 action-result" role="status">
                    <strong>{decision === "Accepted" ? "Quotation accepted" : "Response recorded"}</strong>
                    <p>{message}</p>
                  </div>
                )}

                {depositInv && (
                  <div className="mt-6 rounded border border-[#ff6a00] bg-[#16191f] p-5 space-y-3 quote-noprint">
                    <p className="eyebrow">INSTANT 70% DEPOSIT INVOICE · {depositInv.reference}</p>
                    <h3 className="text-xl font-bold">Confirm your booking slot ({money(depositInv.deposit_cents)})</h3>
                    <p className="text-sm text-mist">
                      Use payment reference <strong className="text-paper">{depositInv.reference}</strong>. Your remaining 30% balance (
                      {money(depositInv.balance_cents)}) is only payable once the job is completed.
                    </p>
                    {depositInv.bank_account && (
                      <pre className="rounded bg-black/40 p-3 text-xs whitespace-pre-wrap border border-white/10">
                        {depositInv.bank_account}
                      </pre>
                    )}
                    <div className="contact-actions pt-1">
                      {depositInv.online_payment_url && (
                        <a href={depositInv.online_payment_url} target="_blank" rel="noopener noreferrer" className="button button-orange">
                          Pay {money(depositInv.deposit_cents)} online ↗
                        </a>
                      )}
                      <button type="button" className="button button-outline button-dark-outline" onClick={() => copyPaymentDetails(depositInv)}>
                        {copied ? "Copied reference!" : "Copy EFT reference & details"}
                      </button>
                      <a
                        href={`https://wa.me/27631387945?text=${encodeURIComponent(
                          `Hi NextGen Solar, I have accepted quotation ${quote.reference} and am sending proof of payment for 70% deposit invoice ${depositInv.reference} (${money(depositInv.deposit_cents)}).`,
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="button button-outline button-dark-outline"
                      >
                        Send proof of payment on WhatsApp ↗
                      </a>
                    </div>
                  </div>
                )}

                {canDecide ? (
                  <div className="mt-7 border-t border-darkgrey pt-5">
                    <h3 className="font-semibold">Your decision</h3>
                    <p className="text-sm text-mist mt-1">Review the scope and total above, then record your decision.</p>
                    <div className="contact-actions mt-4">
                      <button type="button" className="button button-orange" onClick={() => decide("Accepted")} disabled={submitting}>
                        {submitting ? "Submitting…" : "Accept quotation"}
                      </button>
                      <button
                        type="button"
                        className="button button-outline button-dark-outline"
                        onClick={() => decide("Declined")}
                        disabled={submitting}
                      >
                        {submitting ? "Submitting…" : "Decline quotation"}
                      </button>
                    </div>
                    <p className="text-xs text-mist mt-3">This secure link can record one customer decision and expires after 30 days.</p>
                  </div>
                ) : (
                  !depositInv && (
                    <div className="mt-7 border-t border-darkgrey pt-5">
                      <p className="text-sm font-semibold">This quotation is no longer awaiting a customer decision.</p>
                      <p className="text-sm text-mist mt-1">
                        Contact NextGen Solar if you need an updated quotation or have questions about the recorded response.
                      </p>
                    </div>
                  )
                )}
              </>
            )
          )}
        </div>
      </div>
    </section>
  );
}
