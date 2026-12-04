"use client";

import Link from "next/link";
import { FormEvent, useCallback, useEffect, useState } from "react";
import ClaimFields, { Claim } from "@/components/ClaimForm";
import { prepare } from "@/components/JobPhotosClient";
import QuoteLinesEditor from "@/components/QuoteLinesEditor";
import { BuyingItem, CLAIM_PHOTO_STAGES, QuoteLineDraft, emptyQuoteLine, zar } from "@/lib/catalog";
import "./quoting.css";

type Photo = { id: string; stage: string; caption: string; original_name: string; content_type: string; url: string };
type Detail = { item: Claim; quote: Claim | null; quotes: Claim[]; photos: Photo[] };
async function getJson(response: Response) {
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new Error(data?.error || "The request could not be completed.");
  return data;
}
const jsonRequest = (method: string, body: unknown) => ({ method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

export default function ClaimDetailClient({ id }: { id: string }) {
  const endpoint = "/api/admin/claims/" + encodeURIComponent(id);
  const [detail, setDetail] = useState<Detail | null>(null);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [quoting, setQuoting] = useState(false);
  const [lines, setLines] = useState<QuoteLineDraft[]>([emptyQuoteLine()]);
  const [buying, setBuying] = useState<BuyingItem[]>([]);
  const [version, setVersion] = useState(0);

  const load = useCallback(async () => {
    try { setDetail(await getJson(await fetch(endpoint, { cache: "no-store" }))); setVersion(v => v + 1); }
    catch (e) { setError((e as Error).message); }
  }, [endpoint]);
  useEffect(() => { void load(); }, [load]);

  async function run(label: string, work: () => Promise<string>) {
    setBusy(label); setError(""); setMessage("");
    try { setMessage(await work()); }
    catch (e) { setError((e as Error).message); }
    finally { setBusy(""); }
  }
  // Reload photos without resetting unsaved edits in the claim form.
  async function refreshPhotos() {
    const data: Detail = await getJson(await fetch(endpoint, { cache: "no-store" }));
    setDetail(current => current ? { ...current, photos: data.photos } : data);
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const body = Object.fromEntries(new FormData(event.currentTarget));
    void run("save", async () => { await getJson(await fetch(endpoint, jsonRequest("PATCH", body))); await load(); return "Claim saved."; });
  }
  function createQuote(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    void run("quote", async () => {
      const data = await getJson(await fetch("/api/admin/commercial-documents", jsonRequest("POST", {
        kind: "Quotation", claim_id: id, customer_id: detail?.item.customer_id, materials: buying,
        lines: lines.map(l => ({ description: l.description.trim(), quantity: Number(l.quantity), unit: l.unit.trim() || "item", unit_price: Number(l.unit_price) })),
        discount_amount: Number(form.get("discount_amount") || 0), vat_enabled: false,
        notes: String(form.get("notes") ?? "").trim(),
      })));
      setLines([emptyQuoteLine()]); setBuying([]); setQuoting(false);
      await load();
      return "Quotation " + data.item.reference + " created and linked to this claim.";
    });
  }
  function upload(stage: string, input: HTMLInputElement) {
    const files = Array.from(input.files ?? []);
    input.value = "";
    if (!files.length) return;
    void run("upload", async () => {
      let saved = 0;
      try {
        for (const file of files) {
          const form = new FormData();
          form.set("stage", stage);
          form.set("file", file.type === "application/pdf" ? file : await prepare(file));
          await getJson(await fetch(endpoint + "/photos", { method: "POST", body: form }));
          saved++;
        }
      } catch (e) {
        throw new Error(`${saved} of ${files.length} saved. ${(e as Error).message}`);
      } finally { await refreshPhotos(); }
      return saved + " file(s) added.";
    });
  }
  function remove(photo: Photo) {
    if (!window.confirm("Remove " + photo.original_name + " from this claim?")) return;
    void run("remove", async () => { await getJson(await fetch(endpoint + "/photos/" + photo.id, { method: "DELETE" })); await refreshPhotos(); return "File removed."; });
  }
  function caption(photo: Photo, value: string) {
    if (value === photo.caption) return;
    void run("caption", async () => { await getJson(await fetch(endpoint + "/photos/" + photo.id, jsonRequest("PATCH", { caption: value }))); await refreshPhotos(); return "Caption saved."; });
  }

  if (!detail) return <div className="admin-page">{error ? <p className="action-result action-result-error" role="alert">{error}</p> : <p>Loading claim…</p>}</div>;
  const { item, quote, quotes, photos } = detail;

  return <div className="admin-page">
    <div className="admin-page-top">
      <div><p className="eyebrow">NEXTGEN SOLAR / INSURANCE</p><h1>{item.reference}</h1><p>{item.customer_name} · {item.insurer} · {item.status}</p></div>
      <div className="quote-row">
        <Link className="button button-outline button-dark-outline" href="/admin/claims">← All claims</Link>
        <a className="button button-orange" href={"/admin/claims/" + encodeURIComponent(id) + "/report"}>Claim report (PDF)</a>
      </div>
    </div>
    {message && <p className="inline-feedback" role="status">{message}</p>}
    {error && <p className="action-result action-result-error" role="alert">{error}</p>}
    {busy === "upload" && <p role="status">Uploading…</p>}

    <section className="action-panel">
      <strong>Claim details</strong>
      <form key={version} className="admin-form-grid" onSubmit={save}>
        <ClaimFields claim={item}/>
        <label className="admin-form-wide">Linked quotation<select name="quote_document_id" defaultValue={String(item.quote_document_id ?? "")}>
          <option value="">None</option>{quotes.map(q => <option key={String(q.id)} value={String(q.id)}>{q.reference} · {zar(q.amount_cents)} · {q.status}</option>)}
        </select></label>
        <div className="admin-form-wide form-actions"><button className="button button-orange" disabled={Boolean(busy)}>{busy === "save" ? "Saving…" : "Save claim"}</button></div>
      </form>
    </section>

    <section className="data-panel claim-block">
      <div className="quote-row">
        <strong className="quote-grow">Quotation: {quote ? `${quote.reference} · ${zar(quote.amount_cents)} · ${quote.status}` : "none linked yet"}</strong>
        {quote && <a className="button button-small" href={"/admin/documents/" + quote.id}>PDF view</a>}
        <button type="button" className="button button-small button-orange" onClick={() => setQuoting(v => !v)} disabled={!item.customer_id}>{quoting ? "Close" : quote ? "Create a new quote" : "Create quote"}</button>
      </div>
      {quoting && <form className="admin-form-grid" onSubmit={createQuote}>
        <QuoteLinesEditor lines={lines} setLines={setLines} buying={buying} setBuying={setBuying}/>
        <label>Discount (R)<input name="discount_amount" type="number" min="0" step="0.01" defaultValue="0"/></label>
        <label className="admin-form-wide">Quotation notes<textarea name="notes" rows={3} maxLength={4000} placeholder="Scope, exclusions, access notes or payment terms"/></label>
        <div className="admin-form-wide form-actions"><button className="button button-orange" disabled={Boolean(busy)}>{busy === "quote" ? "Saving…" : "Save quotation to claim"}</button></div>
      </form>}
    </section>

    {CLAIM_PHOTO_STAGES.map(stage => {
      const group = photos.filter(p => p.stage === stage.key);
      return <section key={stage.key} className="data-panel claim-block">
        <div className="quote-row">
          <strong className="quote-grow">{stage.label} ({group.length})</strong>
          <label className="button button-small">+ Add {stage.key === "document" ? "file" : "photos"}
            <input className="sr-only" type="file" multiple accept={stage.key === "document" ? "application/pdf,image/*" : "image/*"} disabled={Boolean(busy)} onChange={e => upload(stage.key, e.currentTarget)}/>
          </label>
        </div>
        {group.length > 0 && <ul className="claim-photos">{group.map(photo => <li key={photo.id}>
          {photo.content_type.startsWith("image/")
            ? <a href={photo.url} target="_blank" rel="noopener noreferrer"><img src={photo.url} alt={photo.caption || stage.label + " photo"}/></a>
            : <a href={photo.url} target="_blank" rel="noopener noreferrer">{photo.original_name}</a>}
          <input aria-label={"Caption for " + photo.original_name} placeholder="Caption" maxLength={300} defaultValue={photo.caption} onBlur={e => caption(photo, e.target.value.trim())}/>
          <button type="button" className="button button-small button-outline button-dark-outline" disabled={Boolean(busy)} onClick={() => remove(photo)}>Remove</button>
        </li>)}</ul>}
      </section>;
    })}
  </div>;
}
