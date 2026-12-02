"use client";
import { Page, Panel, Table, useAdmin } from "./shared";

type Row = Record<string, any>;
export default function Tools() {
  const { data, error } = useAdmin<Row>("duplicates");
  return <Page title="Data tools" intro="Download your records and find customers captured twice." error="" loading={false}>
    <Panel title="Export to CSV (owner or administrator)"><div className="centre-actions">{["customers", "enquiries", "jobs", "documents", "payments", "expenses"].map(k =>
      <a key={k} className="button button-small button-orange" href={"/api/admin/export/" + k} download>{k}</a>)}</div></Panel>
    <Panel title="Possible duplicate customers">{error ? <p role="alert">{error}</p> : !data ? <p role="status">Checking…</p> :
      <Table empty="No duplicates found." head={["Why", "Records"]} rows={data.groups.map((g: Row) => [g.reason, <span key="r">{g.items.map((c: Row) => <div key={c.id}>{c.name} · {c.phone || "no phone"} · {c.email || "no email"}</div>)}</span>])} />}</Panel>
  </Page>;
}
