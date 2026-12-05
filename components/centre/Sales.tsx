"use client";
import { useState } from "react";
import SendButtons from "@/components/SendButtons";
import { zar } from "@/lib/catalog";
import { quoteStepMessage } from "@/lib/messages";
import { Page, Panel, Table, useAdmin } from "./shared";

type Row = Record<string, any>;

export default function Sales() {
  const { data, error, reload } = useAdmin<Row>("insights/sales");
  const [running, setRunning] = useState(false);
  const [runStatus, setRunStatus] = useState("");

  async function dispatchAutomations() {
    setRunning(true);
    setRunStatus("Running Day 2/5/10 quote follow-ups, 24h Google review nudges, and 4-month solar/roof recalls…");
    try {
      const res = await fetch("/api/cron/automations", { method: "POST" });
      const out = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(out.error || "Could not run automations.");
      setRunStatus(
        `Checked ${out.due ?? 0} due item(s) — ${out.dispatched ?? 0} sent automatically via WhatsApp/Email, ${out.queued_manual ?? 0} logged.`,
      );
      reload();
    } catch (e) {
      setRunStatus(e instanceof Error ? e.message : "Automation dispatch failed.");
    } finally {
      setRunning(false);
    }
  }

  return (
    <Page
      title="Sales"
      intro="Call the hottest leads first, run automated Day 2, 5 and 10 quote follow-ups, and track paid ad & website campaign win-rates."
      error={error}
      loading={!data}
    >
      {data && (
        <>
          <Panel title="Lead priority">
            <Table
              empty="No open leads."
              head={["Score", "Customer", "Service", "Area", "Age", "Contact"]}
              rows={data.leads.map((l: Row) => [
                <span key="s" className={"centre-tag " + (l.rating === "Hot" ? "good" : l.rating === "Warm" ? "warn" : "")}>
                  {l.rating} {l.score}
                </span>,
                l.customer_name,
                l.service,
                l.area || "—",
                <span key="a">
                  {l.age} d {l.stale && <span className="centre-tag bad">Stale</span>}
                </span>,
                <SendButtons
                  key="c"
                  phone={l.phone}
                  email={l.email}
                  subject={"Your NextGen Solar enquiry " + l.reference}
                  message={`Hi ${l.customer_name}, thank you for your ${l.service} enquiry. When would suit you for us to discuss it?`}
                />,
              ])}
            />
          </Panel>

          <Panel title="Quote follow-ups & recall automation">
            <p style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 10, marginBottom: 12 }}>
              <button type="button" className="button button-small button-orange" disabled={running} onClick={() => void dispatchAutomations()}>
                {running ? "Dispatching…" : "Run automated follow-ups, 24h reviews & 4-month recalls"}
              </button>
              {runStatus && <span role="status" style={{ fontSize: 13 }}>{runStatus}</span>}
            </p>
            <Table
              empty="No follow-ups due."
              head={["Step", "Customer", "Quote", "Value", "Send manually"]}
              rows={data.followUps.map((q: Row) => [
                <span key="s" className="centre-tag warn">
                  {q.step} · {q.days} d
                </span>,
                q.customer_name,
                q.reference,
                zar(q.amount_cents),
                <SendButtons
                  key="c"
                  phone={q.phone}
                  email={q.email}
                  subject={"NextGen Solar quotation " + q.reference}
                  message={quoteStepMessage(q.step, q.customer_name, q.reference, q.amount_cents)}
                />,
              ])}
            />
          </Panel>

          <Panel title="Where work comes from (Attribution & Ad ROI)">
            <Table
              head={["Source / Campaign", "Enquiries", "Quoted", "Won", "Win rate"]}
              rows={data.sources.map((x: Row) => [x.source, x.total, x.quoted, x.won, x.win_rate + "%"])}
            />
          </Panel>
        </>
      )}
    </Page>
  );
}
