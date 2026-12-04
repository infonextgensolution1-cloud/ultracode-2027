"use client";
import SendButtons from "@/components/SendButtons";
import { maintenanceMessage, reorderMessage, thankYouMessage } from "@/lib/messages";
import { Page, Panel, Table, saTime, useAdmin } from "./shared";

type Row = Record<string, any>;
export default function Planner() {
  const { data, error } = useAdmin<Row>("insights/planner");
  const suppliers = new Map<string, Row[]>();
  for (const m of data?.reorder ?? []) { const key = m.supplier_name || "No supplier set"; suppliers.set(key, [...(suppliers.get(key) ?? []), m]); }
  return <Page title="Planner" intro="The next seven days, maintenance coming due, finished jobs to follow up and stock to reorder." error={error} loading={!data}>{data && <>
    <Panel title="Next 7 days"><Table empty="Nothing booked." head={["When", "Booking", "Customer", "Area", "Assigned"]}
      rows={data.bookings.map((b: Row) => [saTime(b.scheduled_start), <span key="t">{b.title} {b.clash && <span className="centre-tag bad">Double booked</span>}</span>, b.customer_name || "—", b.area || "—", b.assigned_to || "Unassigned"])} /></Panel>
    <Panel title="Maintenance due within 30 days"><Table head={["Due", "Customer", "Service", "Remind"]}
      rows={data.maintenance.map((m: Row) => [m.next_due_date, m.customer_name, m.service, <SendButtons key="s" phone={m.phone} email={m.email} subject="NextGen Solar maintenance due" message={maintenanceMessage(m.customer_name, m.service, m.next_due_date)} />])} /></Panel>
    <Panel title="Finished jobs: thank-you and review request"><Table empty="No jobs completed in the last 14 days." head={["Job", "Customer", "Service", "Send"]}
      rows={data.completed.map((j: Row) => [j.reference, j.customer_name, j.service, <SendButtons key="s" phone={j.phone} email={j.email} subject="Thank you from NextGen Solar" message={thankYouMessage(j.customer_name, j.service)} />])} /></Panel>
    <Panel title="Stock to reorder">{suppliers.size === 0 ? <p className="centre-empty">Stock levels are fine.</p> : [...suppliers].map(([name, items]) => <div key={name}>
      <h3>{name}</h3><Table head={["Material", "On hand", "Minimum", "Suggested order"]} rows={items.map(m => [m.name, `${m.quantity} ${m.unit}`, m.minimum_quantity, `${m.suggested} ${m.unit}`])} />
      {items[0].supplier_name && <p><SendButtons phone={items[0].phone} email={items[0].email} subject="NextGen Solar stock order" message={reorderMessage(name, items.map(m => `- ${m.suggested} ${m.unit} ${m.name}`))} /></p>}</div>)}</Panel>
  </>}</Page>;
}
