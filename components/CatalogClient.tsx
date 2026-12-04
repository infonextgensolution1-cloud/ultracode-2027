"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { PriceItem, QUOTE_SERVICES, ServiceMaterial, zar } from "@/lib/catalog";
import "./quoting.css";

type Tab = "price-items" | "service-materials";
type Item = Partial<PriceItem & ServiceMaterial>;

export default function CatalogClient() {
  const [tab, setTab] = useState<Tab>("price-items");
  const [items, setItems] = useState<Item[] | null>(null);
  const [service, setService] = useState("");
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<Item | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const prices = tab === "price-items";

  const load = useCallback(async (signal?: AbortSignal) => {
    try {
      const response = await fetch("/api/admin/" + tab, { cache: "no-store", signal });
      const data = await response.json().catch(() => null);
      if (!response.ok) throw new Error(data?.error || "The list could not be loaded.");
      setItems(data.items);
    } catch (e) { if (!signal?.aborted) setError((e as Error).message); }
  }, [tab]);
  useEffect(() => {
    const controller = new AbortController();
    setItems(null); setEditing(null); setError(""); setMessage("");
    void load(controller.signal);
    return () => controller.abort();
  }, [load]);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const body = { ...Object.fromEntries(form), is_active: form.get("is_active") === "on" };
    setBusy(true); setError(""); setMessage("");
    try {
      const response = await fetch("/api/admin/" + tab + (editing?.id ? "/" + editing.id : ""), {
        method: editing?.id ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) throw new Error(data?.error || "The item could not be saved.");
      setEditing(null); setMessage("Saved. New quotations use this value.");
      await load();
    } catch (e) { setError((e as Error).message); }
    finally { setBusy(false); }
  }

  const term = search.trim().toLowerCase();
  const visible = (items ?? []).filter(i => (!service || i.service === service) && (!term || (i.name ?? "").toLowerCase().includes(term)));
  const rand = (cents?: number) => cents === undefined ? "" : (cents / 100).toFixed(2);

  return <div className="admin-page">
    <div className="admin-page-top">
      <div><p className="eyebrow">NEXTGEN SOLAR / QUOTING</p><h1>PRICE LIST &amp; MATERIALS</h1><p>Rates and materials that fill the quotation drop-downs. Changes do not alter saved quotations or the public website.</p></div>
      <button type="button" className="button button-orange" onClick={() => { setEditing({ service, is_active: 1 }); setMessage(""); }}>+ Add item</button>
    </div>
    <div className="quote-row">
      {([["price-items", "Price list"], ["service-materials", "Materials"]] as const).map(([key, label]) =>
        <button key={key} type="button" aria-pressed={tab === key} className={"button button-small " + (tab === key ? "button-orange" : "button-outline button-dark-outline")} onClick={() => setTab(key)}>{label}</button>)}
    </div>
    {message && <p className="inline-feedback" role="status">{message}</p>}
    {error && <p className="action-result action-result-error" role="alert">{error}</p>}
    {editing && <section className="action-panel">
      <strong>{editing.id ? "Edit item" : "New item"}</strong>
      <form key={tab + (editing.id ?? "new")} className="admin-form-grid" onSubmit={save}>
        <label>Service<select name="service" defaultValue={editing.service ?? ""} required><option value="">Choose a service</option>{QUOTE_SERVICES.map(s => <option key={s}>{s}</option>)}</select></label>
        <label>Item name<input name="name" defaultValue={editing.name} required maxLength={220}/></label>
        <label>Unit<input name="unit" defaultValue={editing.unit} required maxLength={24} placeholder="m², hour, each"/></label>
        {prices ? <>
          <label>Low / standard rate (R)<input name="rate_low" type="number" min="0" step="0.01" required defaultValue={rand(editing.rate_low_cents)}/></label>
          <label>High rate (R, optional)<input name="rate_high" type="number" min="0" step="0.01" defaultValue={rand(editing.rate_high_cents)}/></label>
          <label>Minimum quantity<input name="min_quantity" type="number" min="0" step="0.001" defaultValue={editing.min_quantity ?? 0}/></label>
        </> : <label>Your cost (R per unit)<input name="unit_cost" type="number" min="0" step="0.01" defaultValue={editing.unit_cost_cents ? rand(editing.unit_cost_cents) : ""}/></label>}
        <label className="admin-form-wide">Note<input name="note" defaultValue={editing.note} maxLength={300}/></label>
        <label className="admin-form-wide quote-check"><input name="is_active" type="checkbox" defaultChecked={Boolean(editing.is_active)}/>Show in quotation drop-downs</label>
        <div className="admin-form-wide form-actions"><button className="button button-orange" disabled={busy}>{busy ? "Saving…" : "Save item"}</button><button type="button" className="button button-outline button-dark-outline" onClick={() => setEditing(null)}>Cancel</button></div>
      </form>
    </section>}
    <section className="data-panel mt-5">
      <div className="data-toolbar">
        <div><strong>{prices ? "Price list" : "Materials"}</strong><small>{items ? visible.length + " items" : "Loading…"}</small></div>
        <select aria-label="Filter by service" value={service} onChange={e => setService(e.target.value)}><option value="">All services</option>{QUOTE_SERVICES.map(s => <option key={s}>{s}</option>)}</select>
        <input aria-label="Search items" placeholder="Search items…" value={search} onChange={e => setSearch(e.target.value)}/>
      </div>
      {!items ? <p className="table-empty">Loading…</p> : !visible.length ? <p className="table-empty">No items found.</p> :
        <div className="table-scroll"><table>
          <thead><tr><th>Service</th><th>Item</th><th>Unit</th><th>{prices ? "Rate" : "Your cost"}</th><th>In drop-downs</th><th>Edit</th></tr></thead>
          <tbody>{visible.map(i => <tr key={i.id}>
            <td>{i.service}</td><td><strong>{i.name}</strong>{i.note ? <><br/><small>{i.note}</small></> : null}</td><td>{i.unit}</td>
            <td>{prices ? zar(i.rate_low_cents) + (i.rate_high_cents! > i.rate_low_cents! ? " to " + zar(i.rate_high_cents) : "") : i.unit_cost_cents ? zar(i.unit_cost_cents) : "Not set"}</td>
            <td>{i.is_active ? "Yes" : "No"}</td>
            <td><button type="button" className="button button-small" onClick={() => { setEditing(i); setMessage(""); window.scrollTo({ top: 0, behavior: "smooth" }); }}>Edit</button></td>
          </tr>)}</tbody>
        </table></div>}
    </section>
  </div>;
}
