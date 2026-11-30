import { notFound, redirect } from "next/navigation";
import { getSessionUser } from "@/lib/server/auth";
import { row } from "@/lib/server/db";
import { site } from "@/lib/office-site";
import { LOGO_DATA_URI } from "@/lib/logo";
import PrintButton from "@/components/PrintButton";
import "../../documents/[id]/document.css";

export const dynamic = "force-dynamic";
export const metadata = { title: "Payslip", robots: { index: false, follow: false } };

const zar = (cents: unknown) => new Intl.NumberFormat("en-ZA", { style: "currency", currency: "ZAR" }).format(Number(cents || 0) / 100);

export default async function PayslipPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user || !["owner", "admin", "manager"].includes(user.role)) redirect("/login");
  const { id } = await params;
  const wage = await row(
    "SELECT w.*,s.full_name,s.position,s.employment_type FROM wage_records w JOIN staff_profiles s ON s.id=w.staff_profile_id WHERE w.id=? LIMIT 1",
    [id],
  );
  if (!wage) notFound();
  const address = process.env.NGMS_BUSINESS_ADDRESS?.trim();
  const final = wage.status === "Approved" || wage.status === "Paid";

  const earnings = [
    ["Ordinary hours", wage.hours_worked, wage.rate_cents],
    ["Overtime", wage.overtime_hours, wage.overtime_rate_cents],
    ["Sunday / public holiday", wage.holiday_hours, wage.holiday_rate_cents],
  ].filter(([, hours]) => Number(hours) > 0);
  const deductions = [
    ["UIF", wage.uif_cents],
    ["PAYE", wage.paye_cents],
    ["Advance repayment", wage.advance_cents],
    ["Other deductions", wage.other_deductions_cents],
  ].filter(([, amount]) => Number(amount) > 0);

  return <div className="doc-page">
    <div className="doc-toolbar">
      <PrintButton />
      {!address && <p role="alert">Business address is not configured (NGMS_BUSINESS_ADDRESS). Add it before issuing payslips.</p>}
      {!final && <p role="alert">This wage record is {String(wage.status).toLowerCase()}. Approve it before issuing the payslip.</p>}
      {!wage.position && <p role="alert">This staff member has no position recorded. A payslip should show their occupation.</p>}
      {Number(wage.other_deductions_cents) > 0 && !wage.notes && <p role="alert">Explain the other deductions in the wage record notes.</p>}
    </div>
    <article className="doc-sheet">
      <header>
        <img src={LOGO_DATA_URI} alt="NextGen Maintenance Solutions" />
        <div><h1>PAYSLIP</h1><p>{wage.period_start} to {wage.period_end}</p>{wage.status !== "Paid" && <p>{String(wage.status).toUpperCase()}</p>}</div>
      </header>
      <section className="doc-parties">
        <div><h2>Employer</h2><p>{site.name}</p><p>{address}</p><p>{site.phoneDisplay}</p></div>
        <div><h2>Worker</h2><p>{wage.full_name}</p><p>{wage.position}</p><p>{wage.employment_type}</p></div>
      </section>
      <table>
        <thead><tr><th>Earnings</th><th>Hours</th><th>Hourly rate</th><th>Amount</th></tr></thead>
        <tbody>{earnings.map(([label, hours, rate]) => <tr key={String(label)}><td>{label}</td><td>{Number(hours)}</td><td>{zar(rate)}</td><td>{zar(Math.round(Number(hours) * Number(rate)))}</td></tr>)}</tbody>
      </table>
      <dl className="doc-totals">
        <div><dt>Gross pay</dt><dd>{zar(wage.gross_cents)}</dd></div>
        {deductions.map(([label, amount]) => <div key={String(label)}><dt>{label}</dt><dd>-{zar(amount)}</dd></div>)}
        <div><dt>Total deductions</dt><dd>-{zar(wage.deductions_cents)}</dd></div>
        <div className="doc-total"><dt>Net pay</dt><dd>{zar(wage.net_cents)}</dd></div>
      </dl>
      {wage.notes && <section><h2>Notes</h2><p className="doc-notes">{wage.notes}</p></section>}
      <footer>One Call. All Solutions.</footer>
    </article>
  </div>;
}
