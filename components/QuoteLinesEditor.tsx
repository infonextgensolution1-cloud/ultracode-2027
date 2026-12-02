"use client";

import { Dispatch, SetStateAction, useEffect, useState } from "react";
import { BuyingItem, PriceItem, QuoteLineDraft, ServiceMaterial, emptyQuoteLine, zar } from "@/lib/catalog";
import "./quoting.css";

type Props = {
  lines: QuoteLineDraft[]; setLines: Dispatch<SetStateAction<QuoteLineDraft[]>>;
  buying: BuyingItem[]; setBuying: Dispatch<SetStateAction<BuyingItem[]>>;
};

async function load<T>(path: string): Promise<T[]> {
  const response = await fetch("/api/admin/" + path, { cache: "no-store" });
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new Error(data?.error || "The price list could not be loaded.");
  return data.items;
}
const rand = (cents: number) => (cents / 100).toFixed(2);
const isBlank = (line: QuoteLineDraft) => !line.description.trim() && !line.unit_price;

export default function QuoteLinesEditor({ lines, setLines, buying, setBuying }: Props) {
  const [prices, setPrices] = useState<PriceItem[]>([]);
  const [materials, setMaterials] = useState<ServiceMaterial[]>([]);
  const [service, setService] = useState("");
  const [itemId, setItemId] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [rate, setRate] = useState("");
  const [picked, setPicked] = useState<Record<string, { quantity: string; cost: string }>>({});
  const [markup, setMarkup] = useState("0");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    Promise.all([load<PriceItem>("price-items"), load<ServiceMaterial>("service-materials")])
      .then(([p, m]) => { setPrices(p.filter(i => i.is_active)); setMaterials(m.filter(i => i.is_active)); })
      .catch(e => setError(e.message));
  }, []);

  const services = [...new Set([...prices, ...materials].map(i => i.service))].sort();
  const options = prices.filter(i => i.service === service);
  const item = options.find(i => i.id === itemId);
  const serviceMaterials = materials.filter(i => i.service === service);
  const append = (added: QuoteLineDraft[]) => setLines(current => [...current.filter(l => !isBlank(l)), ...added]);

  function chooseItem(id: string) {
    const next = prices.find(i => i.id === id);
    setItemId(id);
    setRate(next ? rand(next.rate_low_cents) : "");
    setQuantity(next && next.min_quantity > 1 ? String(next.min_quantity) : "1");
    setNotice("");
  }
  function addPriced() {
    if (!item || !(Number(quantity) > 0) || !(Number(rate) >= 0) || rate === "") { setError("Choose an item and enter a quantity and rate."); return; }
    append([{ description: item.name, quantity, unit: item.unit, unit_price: rate, service: item.service }]);
    setError(""); setNotice("Added: " + item.name);
  }
  function chosenMaterials(): BuyingItem[] | null {
    const chosen = serviceMaterials.filter(m => picked[m.id]);
    if (!chosen.length) { setError("Tick at least one material."); return null; }
    const result = chosen.map(m => ({ name: m.name, unit: m.unit, quantity: Number(picked[m.id].quantity), unit_cost: Number(picked[m.id].cost || 0) }));
    if (result.some(m => !(m.quantity > 0) || !(m.unit_cost >= 0))) { setError("Check the material quantities and costs."); return null; }
    setError("");
    return result;
  }
  function materialsToLines() {
    const chosen = chosenMaterials();
    if (!chosen) return;
    const factor = 1 + Number(markup || 0) / 100;
    if (!(factor >= 1)) { setError("Markup must be 0% or more."); return; }
    if (chosen.some(m => m.unit_cost <= 0)) { setError("Enter a cost for each ticked material before adding it as a priced line."); return; }
    append(chosen.map(m => ({ description: m.name, quantity: String(m.quantity), unit: m.unit, unit_price: (m.unit_cost * factor).toFixed(2), service })));
    // Keep the cost so the profit figure includes it.
    setBuying(current => [...current, ...chosen]);
    setPicked({}); setNotice(chosen.length + " material line(s) added to the quotation and costed in the buying list.");
  }
  function materialsToBuying() {
    const chosen = chosenMaterials();
    if (!chosen) return;
    setBuying(current => [...current, ...chosen]);
    setPicked({}); setNotice(chosen.length + " item(s) added to the internal buying list.");
  }
  const update = (index: number, key: keyof QuoteLineDraft, value: string) =>
    setLines(current => current.map((line, i) => i === index ? { ...line, [key]: value } : line));
  const total = lines.reduce((sum, l) => sum + Math.round(Number(l.quantity) * Number(l.unit_price) * 100 || 0), 0);

  return <div className="admin-form-wide quote-builder">
    {/* Enter in a picker field must not submit the quotation. */}
    <fieldset onKeyDown={e => { if (e.key === "Enter" && e.target instanceof HTMLInputElement) e.preventDefault(); }}>
      <legend>Add from price list</legend>
      <div className="quote-row">
        <label>Service<select value={service} onChange={e => { setService(e.target.value); chooseItem(""); setPicked({}); }}>
          <option value="">Choose a service</option>{services.map(s => <option key={s}>{s}</option>)}
        </select></label>
        <label className="quote-grow">Price item<select value={itemId} onChange={e => chooseItem(e.target.value)} disabled={!service}>
          <option value="">{service && !options.length ? "No priced items yet" : "Choose an item"}</option>
          {options.map(i => <option key={i.id} value={i.id}>{i.name} · {zar(i.rate_low_cents)}{i.rate_high_cents > i.rate_low_cents ? " to " + zar(i.rate_high_cents) : ""} / {i.unit}</option>)}
        </select></label>
      </div>
      {item && <>
        <div className="quote-row">
          <label>Quantity ({item.unit})<input type="number" min="0.001" step="0.001" value={quantity} onChange={e => setQuantity(e.target.value)}/></label>
          <label>Rate (R per {item.unit})<input type="number" min="0" step="0.01" value={rate} onChange={e => setRate(e.target.value)}/></label>
          {item.rate_high_cents > item.rate_low_cents && <div className="quote-rates" role="group" aria-label="Choose rate">
            {([["Low", item.rate_low_cents], ["Mid", Math.round((item.rate_low_cents + item.rate_high_cents) / 2)], ["High", item.rate_high_cents]] as const).map(([label, value]) =>
              <button key={label} type="button" className="button button-small button-outline button-dark-outline" onClick={() => setRate(rand(value))}>{label}</button>)}
          </div>}
          <button type="button" className="button button-orange" onClick={addPriced}>Add to quote</button>
        </div>
        {item.note && <small>{item.note}</small>}
        {item.min_quantity > Number(quantity) && <small className="quote-warning" role="alert">Below the minimum of {item.min_quantity} {item.unit}.</small>}
      </>}
      {service && <details>
        <summary>Materials for {service} ({serviceMaterials.length})</summary>
        {serviceMaterials.length === 0 ? <p>No materials listed. Add them under Price list &amp; materials.</p> : <>
          <ul className="quote-materials">{serviceMaterials.map(m => <li key={m.id}>
            <label className="quote-check"><input type="checkbox" checked={Boolean(picked[m.id])} onChange={e => setPicked(current => {
              const next = { ...current };
              if (e.target.checked) next[m.id] = { quantity: "1", cost: m.unit_cost_cents ? rand(m.unit_cost_cents) : "" }; else delete next[m.id];
              return next;
            })}/><span>{m.name} <em>({m.unit}{m.unit_cost_cents ? ", " + zar(m.unit_cost_cents) : ""})</em></span></label>
            {picked[m.id] && <div className="quote-row">
              <label>Quantity<input type="number" min="0.001" step="0.001" value={picked[m.id].quantity} onChange={e => setPicked(c => ({ ...c, [m.id]: { ...c[m.id], quantity: e.target.value } }))}/></label>
              <label>Cost (R per {m.unit})<input type="number" min="0" step="0.01" value={picked[m.id].cost} onChange={e => setPicked(c => ({ ...c, [m.id]: { ...c[m.id], cost: e.target.value } }))}/></label>
            </div>}
          </li>)}</ul>
          <div className="quote-row">
            <label>Markup % (priced lines)<input type="number" min="0" step="1" value={markup} onChange={e => setMarkup(e.target.value)}/></label>
            <button type="button" className="button button-orange" onClick={materialsToLines}>Add as priced lines</button>
            <button type="button" className="button button-outline button-dark-outline" onClick={materialsToBuying}>Add to buying list only</button>
          </div>
        </>}
      </details>}
      {error && <p className="quote-warning" role="alert">{error}</p>}
      {notice && <p role="status">{notice}</p>}
    </fieldset>

    <strong>Quotation line items</strong>
    {lines.map((line, index) => <div key={index} className="quote-row quote-line">
      <label className="quote-grow">Description<input value={line.description} onChange={e => update(index, "description", e.target.value)} required maxLength={240} placeholder="e.g. Solar panel cleaning — labour"/></label>
      <label>Quantity<input type="number" min="0.001" max="100000" step="0.001" value={line.quantity} onChange={e => update(index, "quantity", e.target.value)} required/></label>
      <label>Unit<input value={line.unit} onChange={e => update(index, "unit", e.target.value)} maxLength={24}/></label>
      <label>Unit price (R)<input type="number" min="0" max="10000000" step="0.01" value={line.unit_price} onChange={e => update(index, "unit_price", e.target.value)} required/></label>
      <button type="button" className="button button-small button-outline button-dark-outline" onClick={() => setLines(c => c.length === 1 ? [emptyQuoteLine()] : c.filter((_, i) => i !== index))}>Remove</button>
    </div>)}
    <div className="quote-row">
      <button type="button" className="button button-small button-outline button-dark-outline" onClick={() => setLines(c => [...c, emptyQuoteLine()])}>+ Add blank line</button>
      <strong className="quote-total">Lines total: {zar(total)}</strong>
    </div>

    {buying.length > 0 && <fieldset>
      <legend>Buying list (internal, not shown to the client)</legend>
      <ul className="quote-materials">{buying.map((m, index) => <li key={index} className="quote-row">
        <span className="quote-grow">{m.quantity} {m.unit} · {m.name} · {m.unit_cost ? zar(Math.round(m.unit_cost * m.quantity * 100)) : "no cost set"}</span>
        <button type="button" className="button button-small button-outline button-dark-outline" onClick={() => setBuying(c => c.filter((_, i) => i !== index))}>Remove</button>
      </li>)}</ul>
    </fieldset>}
  </div>;
}
