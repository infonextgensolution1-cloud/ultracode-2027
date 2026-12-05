import { notFound, redirect } from "next/navigation";
import { getSessionUser } from "@/lib/server/auth";
import { row, rows } from "@/lib/server/db";
import { site } from "@/lib/office-site";
import { LOGO_DATA_URI } from "@/lib/logo";
import DownloadPdfButton from "@/components/DownloadPdfButton";
import PrintButton from "@/components/PrintButton";
import "./document.css";

export const dynamic = "force-dynamic";
export const metadata = { title: "Document", robots: { index: false, follow: false } };

const zar = (cents: unknown) => new Intl.NumberFormat("en-ZA", { style: "currency", currency: "ZAR" }).format(Number(cents || 0) / 100);

export default async function DocumentPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user || !["owner", "admin", "manager"].includes(user.role)) redirect("/login");
  const { id } = await params;
  const doc = await row("SELECT * FROM documents WHERE id=? LIMIT 1", [id]);
  if (!doc) notFound();
  const [lines, customer, paid, claim] = await Promise.all([
    rows("SELECT * FROM document_lines WHERE document_id=? ORDER BY sort_order,description", [id]),
    row("SELECT * FROM customers WHERE id=? LIMIT 1", [doc.customer_id]),
    row("SELECT COALESCE(SUM(amount_cents),0) AS total FROM invoice_payments WHERE document_id=?", [id]),
    // An invoice takes the claim details from the quotation it was raised from.
    row("SELECT * FROM insurance_claims WHERE quote_document_id IN (?,?) LIMIT 1", [id, doc.source_document_id ?? id]),
  ]);
  const invoice = doc.kind === "Invoice";
  const total = Number(doc.amount_cents);
  const deposit = Math.round(total * 0.7);
  const account = process.env.NGMS_BANK_ACCOUNT?.trim();

  return <div className="doc-page">
    <div className="doc-toolbar">
      <DownloadPdfButton id={id} />
      <PrintButton />
      {!account && <p role="alert">Banking account number is not configured (NGMS_BANK_ACCOUNT). Add it before sending this document.</p>}
    </div>
    <article className="doc-sheet">
      <header>
        <img src={LOGO_DATA_URI} alt="NextGen Solar" />
        <div><h1>{invoice ? "INVOICE" : "QUOTATION"}</h1><p>{doc.reference}</p><p>Date: {doc.issue_date}</p>{doc.due_date && <p>Due: {doc.due_date}</p>}</div>
      </header>
      <section className="doc-parties">
        <div><h2>From</h2><p>{site.name}</p><p>{site.phoneDisplay}</p><p>{site.serviceArea}</p></div>
        <div><h2>To</h2><p>{doc.customer_name}</p><p>{customer?.service_address}</p><p>{customer?.primary_phone}</p><p>{customer?.primary_email}</p></div>
      </section>
      {claim && <section>
        <h2>Insurance claim</h2>
        <p>{claim.insurer}{claim.claim_number ? " · Claim " + claim.claim_number : ""}{claim.policy_number ? " · Policy " + claim.policy_number : ""}</p>
        <p>NextGen Solar ref {claim.reference} · {claim.damage_type}{claim.incident_date ? " · Incident " + claim.incident_date : ""}</p>
        {Number(claim.excess_cents) > 0 && <p>Policy excess: {zar(claim.excess_cents)}</p>}
      </section>}
      <table>
        <thead><tr><th>Description</th><th>Qty</th><th>Unit price</th><th>Amount</th></tr></thead>
        <tbody>{lines.map(line => <tr key={line.id}><td>{line.description}</td><td>{Number(line.quantity)} {line.unit}</td><td>{zar(line.unit_price_cents)}</td><td>{zar(line.line_total_cents)}</td></tr>)}</tbody>
      </table>
      <dl className="doc-totals">
        <div><dt>Subtotal</dt><dd>{zar(doc.subtotal_cents)}</dd></div>
        {Number(doc.discount_cents) > 0 && <div><dt>Discount</dt><dd>-{zar(doc.discount_cents)}</dd></div>}
        {Number(doc.vat_enabled) === 1 && <div><dt>VAT</dt><dd>{zar(doc.vat_cents)}</dd></div>}
        <div className="doc-total"><dt>Total</dt><dd>{zar(total)}</dd></div>
        {invoice ? <>
          <div><dt>Paid</dt><dd>{zar(paid?.total)}</dd></div>
          <div className="doc-total"><dt>Balance due</dt><dd>{zar(Math.max(0, total - Number(paid?.total || 0)))}</dd></div>
        </> : <>
          <div><dt>70% deposit</dt><dd>{zar(deposit)}</dd></div>
          <div><dt>30% on completion</dt><dd>{zar(total - deposit)}</dd></div>
        </>}
      </dl>
      {doc.notes && <section><h2>Notes</h2><p className="doc-notes">{doc.notes}</p></section>}
      <section><h2>Payment (EFT or cash)</h2><p>Capitec Entrepreneurs Savings Account · JC Gordon{account ? " · Account " + account : ""}</p><p>Reference: {doc.reference}</p></section>
      <footer>One Call. All Solutions.</footer>
    </article>
  </div>;
}
