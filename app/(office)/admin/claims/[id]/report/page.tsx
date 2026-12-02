import { notFound, redirect } from "next/navigation";
import PrintButton from "@/components/PrintButton";
import { CLAIM_PHOTO_STAGES, zar } from "@/lib/catalog";
import { LOGO_DATA_URI } from "@/lib/logo";
import { site } from "@/lib/office-site";
import { getSessionUser } from "@/lib/server/auth";
import { claimDetail } from "@/lib/server/claims";
import "../../../documents/[id]/document.css";
import "./report.css";

export const dynamic = "force-dynamic";
export const metadata = { title: "Claim report", robots: { index: false, follow: false } };

export default async function ClaimReportPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user || !["owner", "admin", "manager"].includes(user.role)) redirect("/login");
  const { id } = await params;
  const detail = await claimDetail(id);
  if (!detail) notFound();
  const { item: claim, quote, lines, photos } = detail;
  const facts: Array<[string, unknown]> = [
    ["Insurer", claim.insurer], ["Claim number", claim.claim_number], ["Policy number", claim.policy_number],
    ["Assessor", [claim.assessor_name, claim.assessor_phone, claim.assessor_email].filter(Boolean).join(" · ")],
    ["Damage type", claim.damage_type], ["Incident date", claim.incident_date], ["Assessment date", claim.assessment_date],
    ["Policy excess", Number(claim.excess_cents) > 0 ? zar(claim.excess_cents) : ""],
  ];

  return <div className="doc-page">
    <div className="doc-toolbar"><PrintButton/><a href={"/admin/claims/" + encodeURIComponent(id)}>← Back to claim</a></div>
    <article className="doc-sheet">
      <header>
        <img src={LOGO_DATA_URI} alt="NextGen Maintenance Solutions"/>
        <div><h1>CLAIM REPORT</h1><p>{claim.reference}</p><p>Date: {new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Johannesburg" })}</p></div>
      </header>
      <section className="doc-parties">
        <div><h2>Prepared by</h2><p>{site.name}</p><p>{site.phoneDisplay}</p><p>{site.serviceArea}</p></div>
        <div><h2>Insured</h2><p>{claim.customer_name}</p><p>{claim.property_address}</p></div>
      </section>
      <section><h2>Claim details</h2><table><tbody>
        {facts.filter(([, value]) => value).map(([label, value]) => <tr key={label}><th scope="row">{label}</th><td>{String(value)}</td></tr>)}
      </tbody></table></section>
      {claim.damage_description && <section><h2>Damage description</h2><p className="doc-notes">{claim.damage_description}</p></section>}
      {claim.cause_findings && <section><h2>Cause and findings</h2><p className="doc-notes">{claim.cause_findings}</p></section>}
      {CLAIM_PHOTO_STAGES.map(stage => {
        const group = photos.filter(photo => String((photo as Record<string, unknown>).stage) === stage.key && String((photo as Record<string, unknown>).content_type).startsWith("image/"));
        if (!group.length) return null;
        return <section key={stage.key}><h2>{stage.key === "document" ? "Supporting images" : stage.label + " photos"}</h2>
          <div className="report-photos">{group.map(photo => {
            const p = photo as unknown as { id: string; url: string; caption: string };
            return <figure key={p.id}><img src={p.url} alt={p.caption || stage.label}/>{p.caption && <figcaption>{p.caption}</figcaption>}</figure>;
          })}</div>
        </section>;
      })}
      {quote && <section><h2>Repair quotation {quote.reference}</h2>
        <table>
          <thead><tr><th>Description</th><th>Qty</th><th>Unit price</th><th>Amount</th></tr></thead>
          <tbody>{lines.map(line => <tr key={line.id}><td>{line.description}</td><td>{Number(line.quantity)} {line.unit}</td><td>{zar(line.unit_price_cents)}</td><td>{zar(line.line_total_cents)}</td></tr>)}</tbody>
        </table>
        <dl className="doc-totals">
          {Number(quote.discount_cents) > 0 && <div><dt>Discount</dt><dd>-{zar(quote.discount_cents)}</dd></div>}
          {Number(quote.vat_enabled) === 1 && <div><dt>VAT</dt><dd>{zar(quote.vat_cents)}</dd></div>}
          <div className="doc-total"><dt>Total</dt><dd>{zar(quote.amount_cents)}</dd></div>
        </dl>
      </section>}
      <section className="report-sign"><p>Name and signature: ______________________</p><p>Date: ______________</p></section>
      <footer>One Call. All Solutions.</footer>
    </article>
  </div>;
}
