"use client";
import { useEffect, useState } from "react";
import { Page, Panel, Table, useAdmin } from "./shared";

type Row = Record<string, any>;

export default function Health() {
  const { data, error, reload } = useAdmin<Row>("system-health");
  const [deployInfo, setDeployInfo] = useState<Row | null>(null);
  const [deployBusy, setDeployBusy] = useState(false);
  const [deployMsg, setDeployMsg] = useState("");
  const [autoBusy, setAutoBusy] = useState(false);
  const [autoMsg, setAutoMsg] = useState("");

  async function loadDeploy() {
    const res = await fetch("/api/admin/deploy", { cache: "no-store" }).catch(() => null);
    if (res && res.ok) setDeployInfo(await res.json());
  }

  useEffect(() => {
    void loadDeploy();
  }, []);

  async function triggerDeploy() {
    if (!window.confirm("Pull latest main from ultracode-2027, run npm build, and restart this HostAfrica server now?")) return;
    setDeployBusy(true);
    setDeployMsg("Pulling ultracode-2027 main, building Next.js, and restarting Passenger…");
    try {
      const res = await fetch("/api/admin/deploy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ switchToUltracode: true }),
      });
      const out = await res.json().catch(() => ({}));
      if (!res.ok || !out.ok) throw new Error(out.error || "Deploy command failed.");
      setDeployMsg(`Updated to commit ${out.commit} and signalled Phusion Passenger restart.`);
      await loadDeploy();
      reload();
    } catch (e) {
      setDeployMsg(e instanceof Error ? e.message : "Deployment failed.");
    } finally {
      setDeployBusy(false);
    }
  }

  async function runAutomationsNow() {
    setAutoBusy(true);
    setAutoMsg("Checking quote follow-ups, 24h Google review nudges, and seasonal recalls…");
    try {
      const res = await fetch("/api/cron/automations", { method: "POST" });
      const out = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(out.error || "Automation run failed.");
      setAutoMsg(`Processed ${out.due ?? 0} due item(s): ${out.dispatched ?? 0} auto-sent, ${out.queued_manual ?? 0} logged.`);
    } catch (e) {
      setAutoMsg(e instanceof Error ? e.message : "Automation run failed.");
    } finally {
      setAutoBusy(false);
    }
  }

  return (
    <Page title="System health" intro="Server settings, one-click HostAfrica live updates from ultracode-2027, and automated customer recalls." error={error} loading={!data}>
      {data && (
        <>
          <Panel title="Live deployment · ultracode-2027">
            <Table
              head={["Branch", "Commit", "Git remote", "HTTPS deploy webhook"]}
              rows={[
                [
                  deployInfo?.branch || "—",
                  deployInfo?.commit || "—",
                  deployInfo?.remote || "—",
                  deployInfo?.webhook_configured ? (
                    <span key="w" className="centre-tag good">Ready (/api/webhooks/deploy)</span>
                  ) : (
                    <span key="w" className="centre-tag warn">Set DEPLOY_WEBHOOK_SECRET</span>
                  ),
                ],
              ]}
            />
            {deployMsg && <p role="status" style={{ marginTop: 10 }}>{deployMsg}</p>}
            <p style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 12 }}>
              <button className="button button-small button-orange" type="button" disabled={deployBusy} onClick={() => void triggerDeploy()}>
                {deployBusy ? "Updating & restarting…" : "Pull ultracode-2027 & restart server"}
              </button>
              <button className="button button-small" type="button" disabled={autoBusy} onClick={() => void runAutomationsNow()}>
                {autoBusy ? "Running automations…" : "Run follow-ups, reviews & recalls now"}
              </button>
            </p>
            {autoMsg && <p role="status" style={{ marginTop: 8 }}>{autoMsg}</p>}
          </Panel>

          <Panel title="Checks">
            <Table
              head={["Check", "Status", "What to do"]}
              rows={data.checks.map((c: Row) => [
                c.name,
                <span key="s" className={"centre-tag " + (c.ok ? "good" : "bad")}>{c.ok ? "OK" : "Needs attention"}</span>,
                c.ok ? "—" : c.fix,
              ])}
            />
          </Panel>

          <Panel title="Server">
            <Table
              head={["Node", "Database tables", "Database size", "Failed sign-ins (24 h)"]}
              rows={[[data.node, data.tables, (data.database_bytes / 1048576).toFixed(1) + " MB", data.failed_logins_24h]]}
            />
            <p>
              <button className="button button-small button-orange" type="button" onClick={reload}>
                Check again
              </button>
            </p>
          </Panel>
        </>
      )}
    </Page>
  );
}
