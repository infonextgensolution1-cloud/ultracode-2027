"use client";

import Link from "next/link";
import { ReactNode, useEffect, useState } from "react";
import SendButtons from "@/components/SendButtons";
import { zar } from "@/lib/catalog";
import { followUpMessage, invoiceMessage } from "@/lib/messages";
import "./quoting.css";

type Item = Record<string, string | number | null>;
type Data = { enquiries: Item[]; followUps: Item[]; draftInvoices: Item[]; invoices: Item[]; jobs: Item[]; completionReports: Item[] };

function Group({ title, href, items, render }: { title: string; href: string; items: Item[]; render: (item: Item) => ReactNode }) {
  return <section className="action-group">
    <div className="action-group-head"><h3>{title} <span>{items.length}</span></h3><Link className="text-link" href={href}>Open</Link></div>
    {items.length ? <ul>{items.map((item, i) => <li key={String(item.id ?? i)}>{render(item)}</li>)}</ul> : <p>Nothing waiting.</p>}
  </section>;
}

export default function ActionList({ version }: { version: number }) {
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/admin/action-list", { cache: "no-store", signal: controller.signal })
      .then(async response => {
        const body = await response.json().catch(() => null);
        if (!response.ok) throw new Error(body?.error || "The action list could not be loaded.");
        setData(body); setError("");
      })
      .catch(e => { if (!controller.signal.aborted) setError(e.message); });
    return () => controller.abort();
  }, [version]);

  if (error) return <p className="quote-warning" role="alert">{error}</p>;
  if (!data) return <p role="status">Loading your action list…</p>;
  return <div className="action-list" aria-label="Needs your attention">
    <Group title="New enquiries" href="/admin/enquiries" items={data.enquiries} render={e => <>
      <strong>{e.customer_name}</strong><span>{e.service}{e.area ? " · " + e.area : ""}</span>
      <SendButtons phone={e.phone} email={e.email} subject="Your NextGen Solar enquiry" message={`Hi ${e.customer_name}, thank you for your ${e.service} enquiry. When would suit you for us to discuss it?`} />
    </>} />
    <Group title="Quotes to follow up" href="/admin/quotes" items={data.followUps} render={q => <>
      <strong>{q.customer_name}</strong><span>{q.reference} · {zar(q.amount_cents)} · {q.days} days waiting</span>
      <SendButtons phone={q.phone} email={q.email} subject={"NextGen Solar quotation " + q.reference} message={followUpMessage(q.customer_name, q.reference, q.amount_cents)} />
    </>} />
    <Group title="Unpaid invoices" href="/admin/invoices" items={data.invoices} render={v => <>
      <strong>{v.customer_name}{Number(v.overdue) === 1 && <em className="tag-overdue">Overdue</em>}{Number(v.paid_cents) > 0 && <em className="tag-part">Part-paid</em>}</strong>
      <span>{v.reference} · {zar(v.balance_cents)} due{v.due_date ? " " + v.due_date : ""}</span>
      <SendButtons phone={v.phone} email={v.email} subject={"NextGen Solar invoice " + v.reference} message={invoiceMessage(v.customer_name, v.reference, v.balance_cents, v.due_date)} />
    </>} />
    <Group title="Draft invoices to send" href="/admin/invoices" items={data.draftInvoices} render={v => <>
      <strong>{v.customer_name}</strong><span>{v.reference} · {zar(v.amount_cents)}</span>
      <a className="text-link" href={"/admin/documents/" + v.id}>Open PDF view</a>
    </>} />
    <Group title="Today’s jobs" href="/admin/calendar" items={data.jobs} render={j => <>
      <strong>{j.title || j.service}</strong><span>{[j.customer_name, j.area, j.status].filter(Boolean).join(" · ")}</span>
    </>} />
    <Group title="Completion reports to finish" href="/admin/jobs" items={data.completionReports} render={r => <>
      <strong>{r.customer_name}</strong><span>{r.reference} · {r.report_photos} of 6 photos</span>
      <a className="text-link" href={"/admin/job-photos/" + encodeURIComponent(String(r.id))}>Add the before and after photos</a>
    </>} />
  </div>;
}
