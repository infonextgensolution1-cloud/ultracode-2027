"use client";
import { useCallback, useEffect, useState } from "react";
import { driveErrorText } from "@/lib/drive-errors";
import "./files.css";

type Status = {
  configured: boolean; connected: boolean; account_email: string; connected_at: string | null;
  counts: Record<string, number>; failed: { media_id: string; error_text: string; original_name: string }[]; unfiled: number;
};

export default function FilesClient() {
  const [status, setStatus] = useState<Status | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const load = useCallback(async () => {
    const response = await fetch("/api/admin/drive", { cache: "no-store" });
    if (response.ok) setStatus(await response.json());
  }, []);

  useEffect(() => {
    load();
    const params = new URLSearchParams(window.location.search);
    if (params.get("drive") === "connected") setMessage("Google Drive is connected.");
    else if (params.get("drive") === "cancelled") setMessage("The Google sign-in was cancelled or expired. Try Connect again.");
    else if (params.get("drive") === "denied") setMessage("Only an owner or administrator can connect Google Drive.");
    else if (params.get("drive_error")) setMessage(driveErrorText(params.get("drive_error") || ""));
  }, [load]);

  async function connect() {
    setBusy(true); setMessage("");
    const response = await fetch("/api/admin/drive/connect", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
    const data = await response.json();
    if (data.url) { window.location.href = data.url; return; }
    setMessage(data.error || "Could not start the Google sign-in."); setBusy(false);
  }

  async function sync() {
    setBusy(true); setMessage("Filing to Google Drive…");
    // Small batches so each request stays well inside the server time limit.
    for (let round = 0; round < 40; round++) {
      const response = await fetch("/api/admin/drive/sync", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
      const data = await response.json();
      if (!response.ok) { setMessage(data.error || "Sync stopped."); break; }
      setMessage(`Filed ${data.done}, failed ${data.failed}, ${data.remaining} still to do…`);
      if (!data.done || !data.remaining) { setMessage(data.remaining ? `Finished this run. ${data.remaining} could not be filed – see below.` : "Everything is filed in Google Drive."); break; }
    }
    await load(); setBusy(false);
  }

  if (!status) return <section className="admin-page files-page"><p>Loading…</p></section>;
  return (
    <section className="admin-page files-page">
      <div className="admin-page-top"><div><p className="eyebrow">NextGen Solar / Files</p><h1>File manager</h1><p>Imported quotes and invoices and job photos are filed automatically, downloaded PDFs are saved too, all in one folder tree in Google Drive. Drive on your PC and phone shows the same folders.</p></div></div>
      {message && <p role="status"><strong>{message}</strong></p>}

      {!status.configured && <p className="import-warn">Google keys are not set on the server yet (GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET).</p>}
      {status.configured && !status.connected && <button className="button button-orange" disabled={busy} onClick={connect}>Connect Google Drive</button>}
      {status.connected && (
        <>
          <p>Connected as <strong>{status.account_email || "your Google account"}</strong>. Filed: <strong>{status.counts.Synced ?? 0}</strong>. Waiting: <strong>{status.unfiled}</strong>.</p>
          <p>
            <button className="button button-orange" disabled={busy || status.unfiled === 0} onClick={sync}>File {status.unfiled} waiting {status.unfiled === 1 ? "file" : "files"} now</button>{" "}
            <button className="button button-dark-outline" disabled={busy} onClick={connect}>Reconnect</button>
          </p>
        </>
      )}

      {status.failed.length > 0 && (
        <>
          <h2>Could not be filed</h2>
          <ul>{status.failed.map(f => <li key={f.media_id}>{f.original_name}: {f.error_text}</li>)}</ul>
        </>
      )}

      <h2>Folder layout in Drive</h2>
      <ul>
        <li>04 Jobs &amp; Completion Reports / Client / Job: Quote, Invoice, Before, After</li>
        <li>02 Quotations, 03 Invoices and 06 Photos / Year / Month: shortcuts to the job files</li>
        <li>Imported documents and older records keep the Customer / Service layout</li>
      </ul>
    </section>
  );
}
