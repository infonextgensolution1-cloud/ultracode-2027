"use client";
import { Page, Panel, Table, useAdmin } from "./shared";

type Row = Record<string, any>;
export default function Health() {
  const { data, error, reload } = useAdmin<Row>("system-health");
  return <Page title="System health" intro="Server settings that need attention. Secret values are never shown." error={error} loading={!data}>{data && <>
    <Panel title="Checks"><Table head={["Check", "Status", "What to do"]} rows={data.checks.map((c: Row) => [c.name, <span key="s" className={"centre-tag " + (c.ok ? "good" : "bad")}>{c.ok ? "OK" : "Needs attention"}</span>, c.ok ? "—" : c.fix])} /></Panel>
    <Panel title="Server"><Table head={["Node", "Database tables", "Database size", "Failed sign-ins (24 h)"]} rows={[[data.node, data.tables, (data.database_bytes / 1048576).toFixed(1) + " MB", data.failed_logins_24h]]} />
      <p><button className="button button-small button-orange" type="button" onClick={reload}>Check again</button></p></Panel>
  </>}</Page>;
}
