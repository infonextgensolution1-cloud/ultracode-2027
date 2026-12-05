"use client";
import { useState } from "react";

export default function DownloadPdfButton({ id }: { id: string }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function download() {
    setBusy(true); setMessage("Preparing PDF…");
    try {
      const response = await fetch(`/api/admin/documents/${encodeURIComponent(id)}/pdf`, { cache: "no-store" });
      if (!response.ok) throw new Error((await response.json().catch(() => ({}))).error || "The PDF could not be created.");
      const name = /filename="([^"]+)"/.exec(response.headers.get("content-disposition") || "")?.[1] || "document.pdf";
      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement("a"); link.href = url; link.download = name;
      document.body.appendChild(link); link.click(); link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
      const drive = response.headers.get("x-drive-status");
      setMessage(drive === "synced" ? "Downloaded and saved to Google Drive." : drive === "failed" ? "Downloaded, but not synced to Drive. Tap Download PDF to retry." : "Downloaded. Google Drive is not connected.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Download failed."); }
    setBusy(false);
  }
  return <>
    <button type="button" className="button button-orange" disabled={busy} onClick={download}>Download PDF</button>
    {message && <p role="status">{message}</p>}
  </>;
}
