"use client";
import { useState } from "react";
import { Page, Panel, Table, saTime, useAdmin } from "./shared";

type Row = Record<string, any>;
export default function Activity() {
  const { data, error } = useAdmin<Row>("activity");
  const [filter, setFilter] = useState("");
  const items: Row[] = (data?.items ?? []).filter((a: Row) => `${a.actor} ${a.action} ${a.entity_type}`.toLowerCase().includes(filter.toLowerCase()));
  return <Page title="Activity" intro="The last 200 recorded actions." error={error} loading={!data}>
    <Panel title="Audit trail"><input aria-label="Filter activity" placeholder="Filter by person, action or record" value={filter} onChange={e => setFilter(e.target.value)} />
      <Table head={["When", "Who", "Action", "Record"]} rows={items.map(a => [saTime(a.created_at), a.actor || "System / customer", String(a.action).replace(/_/g, " "), a.entity_type])} /></Panel>
  </Page>;
}
