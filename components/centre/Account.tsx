"use client";
import { FormEvent, useState } from "react";
import { Page, Panel, Table, saTime, useAdmin } from "./shared";

type Row = Record<string, any>;
export default function Account() {
  const { data, error, reload } = useAdmin<Row>("account");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  async function post(path: string, body: unknown, done: string) {
    setBusy(true); setMessage("");
    try {
      const r = await fetch("/api/admin/account/" + path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const result = await r.json().catch(() => null);
      if (!r.ok) throw new Error(result?.error || "That did not work.");
      setMessage(done); reload(); return true;
    } catch (e) { setMessage((e as Error).message); return false; } finally { setBusy(false); }
  }
  async function change(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget, f = new FormData(form);
    if (f.get("next") !== f.get("again")) return setMessage("The new passwords do not match.");
    if (await post("password", { current: f.get("current"), next: f.get("next") }, "Password changed. Other devices were signed out.")) form.reset();
  }
  return <Page title="My account" intro="Change your password and control signed-in devices." error={error} loading={!data}>{data && <>
    {message && <p className="centre-error" role="status">{message}</p>}
    <Panel title="Change password"><form onSubmit={change}>
      <input name="current" type="password" autoComplete="current-password" placeholder="Current password" aria-label="Current password" required />
      <input name="next" type="password" autoComplete="new-password" placeholder="New password (12+ characters)" aria-label="New password" minLength={12} maxLength={200} required />
      <input name="again" type="password" autoComplete="new-password" placeholder="New password again" aria-label="Repeat new password" required />
      <button className="button button-orange" disabled={busy}>Change password</button></form></Panel>
    <Panel title="Signed-in devices"><Table head={["Device", "Signed in", ""]} rows={data.sessions.map((s: Row) => [s.user_agent || "Unknown", saTime(s.created_at), s.current ? <span key="c" className="centre-tag good">This device</span> : ""])} />
      <p><button className="button button-small button-orange" type="button" disabled={busy} onClick={() => post("sign-out-others", {}, "Other devices signed out.")}>Sign out other devices</button></p></Panel>
  </>}</Page>;
}
