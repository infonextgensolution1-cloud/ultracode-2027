"use client";

import { Dispatch, SetStateAction, useEffect, useState } from "react";
import { BuyingItem, QuoteCosts, QuoteLineDraft, zar } from "@/lib/catalog";
import "./quoting.css";

type Template = { id: string; name: string; lines: QuoteLineDraft[] };
type Props = {
  lines: QuoteLineDraft[]; setLines: Dispatch<SetStateAction<QuoteLineDraft[]>>; buying: BuyingItem[];
  discount: string; setDiscount: (value: string) => void;
  costs: QuoteCosts; setCosts: Dispatch<SetStateAction<QuoteCosts>>;
};
const lineCents = (l: QuoteLineDraft) => Math.round(Number(l.quantity) * Number(l.unit_price) * 100 || 0);
const isSolar = (l: QuoteLineDraft) => l.service === "Solar Panel Cleaning" || /solar/i.test(l.description);

async function api(path: string, init?: RequestInit) {
  const response = await fetch("/api/admin/" + path, { cache: "no-store", headers: { "Content-Type": "application/json" }, ...init });
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new Error(data?.error || "The request could not be completed.");
  return data;
}

export default function QuoteSummary({ lines, setLines, buying, discount, setDiscount, costs, setCosts }: Props) {
  const [templates, setTemplates] = useState<Template[]>([]);
  const [selected, setSelected] = useState("");
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => { api("quote-templates").then(d => setTemplates(d.items)).catch(e => setMessage(e.message)); }, []);

  const subtotal = lines.reduce((sum, l) => sum + lineCents(l), 0);
  const solar = lines.filter(isSolar).reduce((sum, l) => sum + lineCents(l), 0);
  const total = subtotal - Math.round(Number(discount || 0) * 100);
  const labour = Math.round(Number(costs.labourHours || 0) * Number(costs.labourRate || 0) * 100);
  const transport = Math.round(Number(costs.transport || 0) * 100);
  const materials = buying.reduce((sum, m) => sum + Math.round(m.quantity * m.unit_cost * 100), 0);
  const profit = total - labour - transport - materials;
  const uncosted = buying.filter(m => !m.unit_cost).length;
  const set = (key: keyof QuoteCosts, value: string) => setCosts(c => ({ ...c, [key]: value }));
  const off = (cents: number, percent: number) => setDiscount((Math.round(cents * percent / 100) / 100).toFixed(2));

  async function save() {
    try {
      const data = await api("quote-templates", { method: "POST", body: JSON.stringify({ name, lines }) });
      setTemplates(t => [...t, data.item].sort((a, b) => a.name.localeCompare(b.name)));
      setName(""); setMessage("Template saved.");
    } catch (e) { setMessage((e as Error).message); }
  }
  async function remove() {
    if (!selected || !window.confirm("Delete this template?")) return;
    try {
      await api("quote-templates/" + selected, { method: "DELETE" });
      setTemplates(t => t.filter(i => i.id !== selected)); setSelected(""); setMessage("Template deleted.");
    } catch (e) { setMessage((e as Error).message); }
  }
  function use(id: string) {
    setSelected(id);
    const template = templates.find(t => t.id === id);
    if (template) { setLines(template.lines.map(l => ({ ...l }))); setMessage("Template loaded. Check quantities and rates."); }
  }

  return <div className="admin-form-wide quote-builder" onKeyDown={e => { if (e.key === "Enter" && e.target instanceof HTMLInputElement) e.preventDefault(); }}>
    <fieldset>
      <legend>Job templates</legend>
      <div className="quote-row">
        <label className="quote-grow">Load a template<select value={selected} onChange={e => use(e.target.value)}><option value="">Choose a template</option>{templates.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}</select></label>
        {selected && <button type="button" className="button button-small button-outline button-dark-outline" onClick={remove}>Delete template</button>}
      </div>
      <div className="quote-row">
        <label className="quote-grow">Save these lines as<input value={name} onChange={e => setName(e.target.value)} maxLength={120} placeholder="e.g. 20-panel solar clean"/></label>
        <button type="button" className="button button-small button-outline button-dark-outline" onClick={save} disabled={name.trim().length < 2}>Save template</button>
      </div>
      {message && <p role="status">{message}</p>}
    </fieldset>
    <fieldset>
      <legend>Discount</legend>
      <div className="quote-row">
        <label>Discount (ZAR)<input name="discount_amount" type="number" min="0" step="0.01" value={discount} onChange={e => setDiscount(e.target.value)}/></label>
        <button type="button" className="button button-small button-outline button-dark-outline" onClick={() => off(subtotal - solar, 10)} disabled={subtotal <= solar}>NGX10: 10% off (not solar)</button>
        <button type="button" className="button button-small button-outline button-dark-outline" onClick={() => off(solar, 15)} disabled={!solar}>Solar plan: 15% off solar</button>
        <button type="button" className="button button-small button-outline button-dark-outline" onClick={() => setDiscount("0")}>Clear</button>
      </div>
      <small>Press a button again after changing the lines.</small>
    </fieldset>
    <fieldset>
      <legend>Your costs and profit (never shown to the client)</legend>
      <div className="quote-row">
        <label>Labour hours<input type="number" min="0" step="0.25" value={costs.labourHours} onChange={e => set("labourHours", e.target.value)}/></label>
        <label>Labour cost per hour (R)<input type="number" min="0" step="0.01" value={costs.labourRate} onChange={e => set("labourRate", e.target.value)}/></label>
        <label>Transport cost (R)<input type="number" min="0" step="0.01" value={costs.transport} onChange={e => set("transport", e.target.value)}/></label>
      </div>
      <dl className="quote-profit">
        <div><dt>Client total (before VAT)</dt><dd>{zar(total)}</dd></div>
        <div><dt>Labour</dt><dd>{zar(labour)}</dd></div>
        <div><dt>Materials (buying list)</dt><dd>{zar(materials)}</dd></div>
        <div><dt>Transport</dt><dd>{zar(transport)}</dd></div>
        <div className="quote-profit-total"><dt>Profit</dt><dd>{zar(profit)}{total > 0 ? " (" + Math.round(profit / total * 100) + "%)" : ""}</dd></div>
      </dl>
      {uncosted > 0 && <p className="quote-warning" role="alert">{uncosted} material(s) have no cost, so the profit is overstated.</p>}
      {!labour && !materials && !transport && <p className="quote-warning">No costs entered yet.</p>}
    </fieldset>
  </div>;
}
