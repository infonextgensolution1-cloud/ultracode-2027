"use client";
import SendButtons from "@/components/SendButtons";
import { zar } from "@/lib/catalog";
import { paymentReminder } from "@/lib/messages";
import { Page, Panel, Table, useAdmin } from "./shared";

type Row = Record<string, any>;
export default function Money() {
  const { data, error } = useAdmin<Row>("insights/money");
  const max = Math.max(1, ...(data?.cashflow ?? []).flatMap((m: Row) => [m.income_cents, m.spend_cents]));
  const net = (m: Row) => m.income_cents - m.spend_cents;
  return <Page title="Money" intro="Cash received, cash paid out, who owes you and which jobs make money." error={error} loading={!data}>{data && <>
    <section className="metric-grid">
      {[["Received this month", data.current.income_cents, "Last month " + zar(data.previous.income_cents)],
        ["Paid out this month", data.current.spend_cents, "Last month " + zar(data.previous.spend_cents)],
        ["Net cash this month", net(data.current), "Last month " + zar(net(data.previous))],
        ["Owed to you", data.outstanding_cents, data.debtors.length + " open invoices"]].map(([label, value, note]) =>
        <article className="metric-card" key={label as string}><span className="metric-label">{label}</span><strong style={{ fontSize: "1.5rem" }}>{zar(value as number)}</strong><small>{note}</small></article>)}
    </section>
    <Panel title="Six-month cash flow"><div className="centre-chart">{data.cashflow.map((m: Row) => <div className="centre-month" key={m.month}>
      <div className="centre-bars" role="img" aria-label={`${m.month}: received ${zar(m.income_cents)}, paid out ${zar(m.spend_cents)}`}><i title={zar(m.income_cents)} style={{ height: m.income_cents / max * 100 + "%" }} /><i title={zar(m.spend_cents)} style={{ height: m.spend_cents / max * 100 + "%" }} /></div>
      <span>{m.month}</span></div>)}</div><p className="centre-empty">Orange: received. Black: paid expenses and purchases.</p></Panel>
    <Panel title="Debtors ageing"><Table head={data.ageing.map((a: Row) => a.bucket)} rows={[data.ageing.map((a: Row) => zar(a.total_cents))]} /></Panel>
    <Panel title="Payment reminders"><Table empty="No money outstanding." head={["Customer", "Invoice", "Balance", "Days late", "Send (you approve)"]}
      rows={data.debtors.map((d: Row) => [d.customer_name, <a className="text-link" key="a" href={"/admin/documents/" + d.id}>{d.reference}</a>, zar(d.balance_cents),
        <span key="t" className={"centre-tag " + (d.days_late > 30 ? "bad" : d.days_late > 0 ? "warn" : "good")}>{d.days_late} · {d.tone}</span>,
        <SendButtons key="s" phone={d.phone} email={d.email} subject={"NextGen Solar invoice " + d.reference} message={paymentReminder(d.days_late ? d.tone : "Friendly", d.customer_name, d.reference, d.balance_cents, d.due_date)} />])} /></Panel>
    <Panel title="Job profitability (excluding VAT)"><Table empty="Add job costs or invoices to see profit." head={["Job", "Customer", "Invoiced", "Cost", "Profit", "Margin"]}
      rows={data.profitability.map((j: Row) => [j.reference, j.customer_name, zar(j.invoiced_cents), zar(j.cost_cents), zar(j.profit_cents),
        <span key="m" className={"centre-tag " + (j.profit_cents < 0 ? "bad" : j.margin !== null && j.margin < 20 ? "warn" : "good")}>{j.margin === null ? "Not invoiced" : j.margin + "%"}</span>])} /></Panel>
  </>}</Page>;
}
