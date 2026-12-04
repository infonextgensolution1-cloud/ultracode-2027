"use client";

import Link from "next/link";
import { ChangeEvent, DragEvent, useCallback, useEffect, useRef, useState } from "react";
import "./quoting.css";
import "./import.css";

type Line = { description: string; quantity: number; unit: string; unit_price: number; total: number };
type Data = {
  kind: "Quotation" | "Invoice"; reference: string; issue_date: string; due_date: string; customer_name: string; phone: string; email: string;
  address: string; status: string; lines: Line[]; discount: number; vat: number; total: number; notes: string; customer_id?: string;
};
type Item = {
  id: string; original_name: string; status: string; method: string; confidence: number; data: Data; warnings: string[];
  duplicates: string[]; blocking: boolean; match: { id: string; name: string } | null; balanced: boolean; document_id: string | null; file_url: string;
};
type Progress = { name: string; state: "waiting" | "reading" | "done" | "failed"; message?: string };

const rand = (n: number) => "R " + (Math.round(n * 100) / 100).toLocaleString("en-ZA", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const STATUSES: Record<string, string[]> = { Quotation: ["Draft", "Sent", "Accepted", "Declined", "Expired", "Cancelled"], Invoice: ["Draft", "Sent", "Overdue", "Paid", "Cancelled"] };

async function json(response: Response) {
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new Error(data?.error || "The request could not be completed.");
  return data;
}
const send = (url: string, method: string, body?: unknown) =>
  fetch(url, { method, headers: body ? { "Content-Type": "application/json" } : undefined, body: body ? JSON.stringify(body) : undefined }).then(json);

function ItemCard({ item, onChange, onGone }: { item: Item; onChange: (item: Item) => void; onGone: (id: string, imported: boolean) => void }) {
  const [data, setData] = useState<Data>(item.data);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const editable = item.status === "Review";
  const sum = Math.round(data.lines.reduce((s, l) => s + l.total, 0) * 100) / 100;
  const expected = Math.round((sum - data.discount + data.vat) * 100) / 100;
  const balanced = data.lines.length > 0 && Math.abs(expected - data.total) <= 1;
  const set = <K extends keyof Data>(key: K, value: Data[K]) => setData(d => ({ ...d, [key]: value }));
  function setLine(index: number, patch: Partial<Line>) {
    setData(d => ({ ...d, lines: d.lines.map((line, i) => {
      if (i !== index) return line;
      const next = { ...line, ...patch };
      if ("quantity" in patch || "unit_price" in patch) next.total = Math.round(next.quantity * next.unit_price * 100) / 100;
      return next;
    }) }));
  }
  async function run(label: string, work: () => Promise<void>) {
    setBusy(label); setError("");
    try { await work(); } catch (e) { setError((e as Error).message); } finally { setBusy(""); }
  }
  const approve = () => run("Importing…", async () => {
    await send("/api/admin/imports/" + item.id, "PATCH", data);
    await send("/api/admin/imports/" + item.id + "/approve", "POST");
    onGone(item.id, true);
  });
  const skip = () => run("Skipping…", async () => { await send("/api/admin/imports/" + item.id + "/skip", "POST"); onGone(item.id, false); });
  const remove = () => run("Deleting…", async () => { await send("/api/admin/imports/" + item.id, "DELETE"); onGone(item.id, false); });
  const reread = () => run("Reading with AI…", async () => {
    const result = await send("/api/admin/imports/" + item.id + "/reread", "POST");
    setData(result.item.data); onChange(result.item);
  });
  const tone = item.confidence >= 85 ? "good" : item.confidence >= 60 ? "mid" : "low";

  return <section className="import-card">
    <header>
      <div>
        <strong>{item.original_name}</strong>
        <div className="import-badges">
          <span className={"import-badge " + tone}>{item.confidence}% sure</span>
          <span className="import-badge">{item.method === "ai" ? "READ BY AI" : item.method === "manual" ? "TYPE BY HAND" : "READ FREE"}</span>
          {item.status === "Imported" && <span className="import-badge good">IMPORTED</span>}
        </div>
      </div>
      <a className="button button-small" href={item.file_url} target="_blank" rel="noopener noreferrer">View PDF</a>
    </header>
    {item.duplicates.map(note => <p key={note} className={"import-note" + (item.blocking ? " warn" : "")}>{note}</p>)}
    {item.warnings.length > 0 && editable && <p className="import-note">{item.warnings.join(" ")}</p>}
    {item.match && editable && !data.customer_id && <p className="import-note">Will link to the existing customer <b>{item.match.name}</b>.</p>}
    {error && <p className="import-note warn" role="alert">{error}</p>}
    <fieldset disabled={!editable || !!busy} style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }}>
      <div className="admin-form-grid">
        <label>Type<select value={data.kind} onChange={e => { const kind = e.target.value as Data["kind"]; setData(d => ({ ...d, kind, status: STATUSES[kind].includes(d.status) ? d.status : "" })); }}><option>Quotation</option><option>Invoice</option></select></label>
        <label>Reference<input value={data.reference} onChange={e => set("reference", e.target.value)} placeholder="Auto if empty" maxLength={40}/></label>
        <label>Date<input type="date" value={data.issue_date} onChange={e => set("issue_date", e.target.value)}/></label>
        <label>Due date<input type="date" value={data.due_date} onChange={e => set("due_date", e.target.value)}/></label>
        <label>Status<select value={data.status} onChange={e => set("status", e.target.value)}><option value="">Automatic</option>{STATUSES[data.kind].map(s => <option key={s}>{s}</option>)}</select></label>
        <label>Customer name<input value={data.customer_name} onChange={e => set("customer_name", e.target.value)} maxLength={180}/></label>
        <label>Phone<input value={data.phone} onChange={e => set("phone", e.target.value)} type="tel" maxLength={40}/></label>
        <label>Email<input value={data.email} onChange={e => set("email", e.target.value)} type="email" maxLength={254}/></label>
        <label className="admin-form-wide" style={{ gridColumn: "1/-1" }}>Address<input value={data.address} onChange={e => set("address", e.target.value)} maxLength={500}/></label>
      </div>
      <div className="import-lines">
        <div className="import-line head"><span>Description</span><span>Qty</span><span>Unit price</span><span>Total</span><span/></div>
        {data.lines.map((line, i) => <div className="import-line" key={i}>
          <input aria-label="Description" value={line.description} onChange={e => setLine(i, { description: e.target.value })}/>
          <input aria-label="Quantity" type="number" step="any" min="0" value={line.quantity} onChange={e => setLine(i, { quantity: Number(e.target.value) })}/>
          <input aria-label="Unit price" type="number" step="0.01" min="0" value={line.unit_price} onChange={e => setLine(i, { unit_price: Number(e.target.value) })}/>
          <input aria-label="Line total" type="number" step="0.01" min="0" value={line.total} onChange={e => setLine(i, { total: Number(e.target.value) })}/>
          <button type="button" className="button-small button" aria-label="Remove line" onClick={() => setData(d => ({ ...d, lines: d.lines.filter((_, n) => n !== i) }))}>×</button>
        </div>)}
        {editable && <button type="button" className="button button-small" onClick={() => setData(d => ({ ...d, lines: [...d.lines, { description: "", quantity: 1, unit: "item", unit_price: 0, total: 0 }] }))}>+ Add line</button>}
      </div>
      <div className="import-totals">
        <label>Discount (R)<input type="number" step="0.01" min="0" value={data.discount} onChange={e => set("discount", Number(e.target.value))}/></label>
        <label>VAT (R)<input type="number" step="0.01" min="0" value={data.vat} onChange={e => set("vat", Number(e.target.value))}/></label>
        <label>Total (R)<input type="number" step="0.01" min="0" value={data.total} onChange={e => set("total", Number(e.target.value))}/></label>
      </div>
      <p className="import-sum">Lines add up to {rand(sum)}; with discount and VAT that is {rand(expected)}. <b className={balanced ? "ok" : "bad"}>{balanced ? "Matches the total." : "Does not match the total."}</b>{!balanced && editable && <> <button type="button" className="button button-small" onClick={() => set("total", expected)}>Use {rand(expected)}</button></>}</p>
    </fieldset>
    {editable && <div className="import-actions">
      <button type="button" className="button button-orange" onClick={approve} disabled={!!busy || !balanced}>{busy || "Approve & import"}</button>
      <button type="button" className="button button-small" onClick={reread} disabled={!!busy}>Read with AI</button>
      <button type="button" className="button button-small" onClick={skip} disabled={!!busy}>Skip</button>
      <button type="button" className="button button-small grow" onClick={remove} disabled={!!busy}>Delete</button>
    </div>}
    {item.status === "Imported" && item.document_id && <div className="import-actions"><Link className="button button-small" href={"/admin/documents/" + item.document_id}>Open saved {data.kind.toLowerCase()}</Link></div>}
  </section>;
}

export default function ImportClient() {
  const [tab, setTab] = useState<"Review" | "Imported">("Review");
  const [items, setItems] = useState<Item[] | null>(null);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [progress, setProgress] = useState<Progress[]>([]);
  const [error, setError] = useState("");
  const [over, setOver] = useState(false);
  const [bulk, setBulk] = useState("");
  const batch = useRef("");
  const working = useRef(false);

  const load = useCallback(async (which: "Review" | "Imported") => {
    try { const data = await json(await fetch("/api/admin/imports?status=" + which, { cache: "no-store" })); setItems(data.items); setCounts(data.counts); setError(""); }
    catch (e) { setItems([]); setError((e as Error).message); }
  }, []);
  useEffect(() => { setItems(null); load(tab); }, [tab, load]);

  async function upload(files: File[]) {
    const pdfs = files.filter(f => f.type === "application/pdf" || f.name.toLowerCase().endsWith(".pdf"));
    if (working.current || !pdfs.length) { if (!pdfs.length) setError("Choose PDF files."); return; }
    working.current = true; setError("");
    setProgress(pdfs.map(f => ({ name: f.name, state: "waiting" })));
    const mark = (i: number, patch: Partial<Progress>) => setProgress(list => list.map((p, n) => n === i ? { ...p, ...patch } : p));
    for (const [i, file] of pdfs.entries()) {
      mark(i, { state: "reading" });
      try {
        const form = new FormData(); form.set("file", file); if (batch.current) form.set("batch_id", batch.current);
        const data = await json(await fetch("/api/admin/imports", { method: "POST", body: form }));
        batch.current = data.batch_id; mark(i, { state: "done" });
      } catch (e) { mark(i, { state: "failed", message: (e as Error).message }); }
    }
    working.current = false; setTab("Review"); load("Review");
  }
  const onPick = (e: ChangeEvent<HTMLInputElement>) => { upload(Array.from(e.target.files ?? [])); e.target.value = ""; };
  const onDrop = (e: DragEvent) => { e.preventDefault(); setOver(false); upload(Array.from(e.dataTransfer.files)); };

  const gone = (id: string, imported: boolean) => {
    setItems(list => (list ?? []).filter(i => i.id !== id));
    setCounts(c => ({ ...c, Review: Math.max(0, (c.Review ?? 1) - 1), ...(imported ? { Imported: (c.Imported ?? 0) + 1 } : {}) }));
  };
  const sure = (items ?? []).filter(i => i.status === "Review" && i.confidence >= 85 && i.balanced && !i.blocking && !i.duplicates.length);
  async function approveSure() {
    for (const [n, item] of sure.entries()) {
      setBulk(`Importing ${n + 1} of ${sure.length}…`);
      try { await send("/api/admin/imports/" + item.id + "/approve", "POST"); gone(item.id, true); } catch (e) { setError(item.original_name + ": " + (e as Error).message); }
    }
    setBulk(""); load(tab);
  }

  return <div className="admin-page">
    <div className="admin-page-top">
      <div><p className="eyebrow">NEXTGEN SOLAR / DATA</p><h1>IMPORT OLD PDFs</h1><p>Drop in old quotations and invoices. Check what was read, then approve to save them to the customers, quotations and invoices.</p></div>
    </div>
    {error && <p className="action-result action-result-error" role="alert">{error}</p>}
    <label className={"import-drop" + (over ? " over" : "")} onDragOver={e => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={onDrop}>
      <strong>Tap to choose PDFs, or drop them here</strong>
      <small>Quotations and invoices, text or scanned. Many at once is fine.</small>
      <input type="file" accept="application/pdf,.pdf" multiple onChange={onPick}/>
    </label>
    {progress.length > 0 && <ul className="import-progress">{progress.map((p, i) => <li key={i}><span>{p.name}</span><span className={p.state === "failed" ? "bad" : ""}>{p.state === "failed" ? p.message : p.state === "done" ? "Read" : p.state === "reading" ? "Reading…" : "Waiting"}</span></li>)}</ul>}
    <div className="import-tabs">
      <button type="button" className={tab === "Review" ? "on" : ""} onClick={() => setTab("Review")}>To review ({counts.Review ?? 0})</button>
      <button type="button" className={tab === "Imported" ? "on" : ""} onClick={() => setTab("Imported")}>Imported ({counts.Imported ?? 0})</button>
      {tab === "Review" && sure.length > 0 && <button type="button" className="button button-orange button-small" onClick={approveSure} disabled={!!bulk}>{bulk || `Approve the ${sure.length} that look right`}</button>}
    </div>
    {!items ? <p className="table-empty">Loading…</p> : !items.length ? <p className="table-empty">{tab === "Review" ? "Nothing waiting. Upload some PDFs above." : "Nothing imported yet."}</p> :
      items.map(item => <ItemCard key={item.id} item={item} onChange={next => setItems(list => (list ?? []).map(i => i.id === next.id ? next : i))} onGone={gone}/>)}
    <p className="module-footnote">Imported records are history: nothing is sent to customers and no jobs are created. Old quotations nobody answered are saved as Expired so they do not appear as follow-ups. Paid invoices get one payment dated on the invoice date.</p>
  </div>;
}
