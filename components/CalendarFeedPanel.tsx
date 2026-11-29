"use client";

import { useEffect, useState } from "react";

export default function CalendarFeedPanel() {
  const [active, setActive] = useState(false);
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    fetch("/api/admin/calendar-feed", { cache: "no-store" }).then(r => r.ok ? r.json() : null).then(d => setActive(Boolean(d?.active))).catch(() => undefined);
  }, []);

  async function change(method: "POST" | "DELETE") {
    if (active && !window.confirm(method === "POST" ? "Replace your link? Calendars using the old link stop updating." : "Turn off your calendar link?")) return;
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/admin/calendar-feed", { method });
      const data = await response.json().catch(() => null);
      if (!response.ok) throw new Error(data?.error || "The calendar link could not be changed.");
      setActive(method === "POST");
      setUrl(data.url ?? "");
      setMessage(method === "POST" ? "Link created. Copy it now; it is only shown once." : "Calendar link turned off.");
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "The calendar link could not be changed.");
    } finally {
      setBusy(false);
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setMessage("Link copied.");
    } catch {
      setMessage("Press and hold the link to copy it.");
    }
  }

  return <section className="action-panel calendar-feed">
    <div className="action-panel-head"><div><strong>Show appointments on your phone</strong><small>A private read-only link for your calendar app. Anyone with the link can see your appointments.</small></div></div>
    <div className="form-actions">
      <button type="button" className="button button-orange" disabled={busy} onClick={() => void change("POST")}>{active ? "Replace link" : "Create calendar link"}</button>
      {active && <button type="button" className="button button-outline button-dark-outline" disabled={busy} onClick={() => void change("DELETE")}>Turn off</button>}
    </div>
    {url && <>
      <input readOnly value={url} aria-label="Calendar link" onFocus={e => e.currentTarget.select()} />
      <div className="form-actions">
        <button type="button" className="button button-outline button-dark-outline" onClick={() => void copy()}>Copy link</button>
        <a className="button button-outline button-dark-outline" href={url.replace(/^https?:/, "webcal:")}>Subscribe on iPhone</a>
      </div>
      <p>Google Calendar: on a computer, open calendar.google.com, choose + next to Other calendars, then From URL, and paste the link. Google can take several hours to refresh.</p>
    </>}
    {message && <p className="inline-feedback" role="status">{message}</p>}
  </section>;
}
