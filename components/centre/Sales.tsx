"use client";
import SendButtons from "@/components/SendButtons";
import { zar } from "@/lib/catalog";
import { quoteStepMessage } from "@/lib/messages";
import { Page, Panel, Table, useAdmin } from "./shared";

type Row = Record<string, any>;
export default function Sales() {
  const { data, error } = useAdmin<Row>("insights/sales");
  return <Page title="Sales" intro="Call the hottest leads first, follow up quotes on day 2, 5 and 10, and see which sources win work." error={error} loading={!data}>{data && <>
    <Panel title="Lead priority"><Table empty="No open leads." head={["Score", "Customer", "Service", "Area", "Age", "Contact"]}
      rows={data.leads.map((l: Row) => [<span key="s" className={"centre-tag " + (l.rating === "Hot" ? "good" : l.rating === "Warm" ? "warn" : "")}>{l.rating} {l.score}</span>, l.customer_name, l.service, l.area || "—",
        <span key="a">{l.age} d {l.stale && <span className="centre-tag bad">Stale</span>}</span>,
        <SendButtons key="c" phone={l.phone} email={l.email} subject={"Your NextGen Solar enquiry " + l.reference} message={`Hi ${l.customer_name}, thank you for your ${l.service} enquiry. When would suit you for us to discuss it?`} />])} /></Panel>
    <Panel title="Quote follow-ups due"><Table empty="No follow-ups due." head={["Step", "Customer", "Quote", "Value", "Send (you approve)"]}
      rows={data.followUps.map((q: Row) => [<span key="s" className="centre-tag warn">{q.step} · {q.days} d</span>, q.customer_name, q.reference, zar(q.amount_cents),
        <SendButtons key="c" phone={q.phone} email={q.email} subject={"NextGen Solar quotation " + q.reference} message={quoteStepMessage(q.step, q.customer_name, q.reference, q.amount_cents)} />])} /></Panel>
    <Panel title="Where work comes from"><Table head={["Source", "Enquiries", "Quoted", "Won", "Win rate"]} rows={data.sources.map((x: Row) => [x.source, x.total, x.quoted, x.won, x.win_rate + "%"])} /></Panel>
  </>}</Page>;
}
