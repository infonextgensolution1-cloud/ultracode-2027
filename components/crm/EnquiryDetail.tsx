"use client";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { whatsappUrl, mailtoUrl } from "@/lib/messages";
import { zar } from "@/lib/catalog";
import { activityLabel, firstReplyMessage } from "@/lib/enquiry-crm";
import { api, fromLocalInput, logContact, relative, saDateTime, sourceLabel, stageClass, telUrl, toLocalInput, type Enquiry } from "./shared";
import "./crm.css";

type Activity = { id: string; kind: string; body: string | null; media_id: string | null; created_at: string; created_by_name: string };
type Detail = {
  item: Enquiry & { details: string };
  activity: Activity[];
  photos: { media_id: string; url: string; received_at: string }[];
  quotes: { id: string; reference: string; status: string; amount_cents: number; issue_date: string }[];
  customer: { id: string; display_name: string; customer_type: string; primary_phone: string; primary_email: string; service_address: string } | null;
  stages: string[];
  lost_reasons: string[];
};

export default function EnquiryDetail({ id }: { id: string }) {
  const [data, setData] = useState<Detail | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const path = "enquiries/" + encodeURIComponent(id);

  const load = useCallback(async () => {
    try { setData(await api<Detail>(path + "/detail")); setError(""); }
    catch (e) { setError(e instanceof Error ? e.message : "The enquiry could not be loaded."); }
  }, [path]);
  useEffect(() => { void load(); }, [load]);

  async function save(action: string, method: "PATCH" | "POST", body: unknown, done: string) {
    setError(""); setNotice("");
    try { setData(await api<Detail>(path + "/" + action, { method, body: JSON.stringify(body) })); setNotice(done); return true; }
    catch (e) { setError(e instanceof Error ? e.message : "That could not be saved."); return false; }
  }

  if (!data) return <div className="admin-page crm"><BackLink />{error ? <p className="crm-error" role="alert">{error}</p> : <p className="crm-empty" role="status">Loading enquiry…</p>}</div>;
  const item = data.item;
  const reply = firstReplyMessage(item.customer_name, item.service);

  return <div className="admin-page crm">
    <BackLink />
    <header className="crm-detail-head">
      <p className="eyebrow">{item.reference} · {sourceLabel(item.source)} · received {saDateTime(item.created_at)}</p>
      <h1>{item.customer_name}</h1>
      <p className="crm-card-job">{item.service}{item.area ? " · " + item.area : ""}</p>
      <div className="crm-tags">
        <span className={stageClass(item.status)}>{item.status}{item.status === "Lost" && item.lost_reason ? ": " + item.lost_reason : ""}</span>
        <span className={"crm-rating crm-rating-" + item.rating.toLowerCase()}>{item.rating} {item.score}</span>
        {item.waiting_on_you && <span className="crm-flag crm-flag-waiting">Waiting on you</span>}
        {item.overdue && <span className="crm-flag crm-flag-overdue">Overdue</span>}
      </div>
      <div className="crm-contact">
        {item.phone && <a className="crm-button" href={telUrl(item.phone)} onClick={() => { logContact(item.id, "call_tap", "Tapped Call"); setNotice("Once you have spoken to them, add a Call, WhatsApp or Email entry to the timeline below."); setTimeout(() => void load(), 1500); }}>Call {item.phone}</a>}
        {item.phone && <a className="crm-button crm-button-wa" href={whatsappUrl(item.phone, reply)} target="_blank" rel="noopener noreferrer" onClick={() => { logContact(item.id, "whatsapp_tap", "Opened WhatsApp"); setNotice("Once you have spoken to them, add a Call, WhatsApp or Email entry to the timeline below."); setTimeout(() => void load(), 1500); }}>WhatsApp</a>}
        {item.email && <a className="crm-button" href={mailtoUrl(item.email, "Your NextGen Solar enquiry " + item.reference, reply)} onClick={() => { logContact(item.id, "email_tap", "Opened an email"); setNotice("Once you have spoken to them, add a Call, WhatsApp or Email entry to the timeline below."); setTimeout(() => void load(), 1500); }}>Email</a>}
      </div>
    </header>

    {notice && <p className="crm-notice" role="status">{notice}</p>}
    {error && <p className="crm-error" role="alert">{error}</p>}

    <div className="crm-detail-grid">
      <div className="crm-col">
        <StagePanel item={item} stages={data.stages} reasons={data.lost_reasons} onSave={body => save("stage", "PATCH", body, "Stage saved.")} />
        <NextStepPanel item={item} onSave={body => save("next-step", "PATCH", body, "Next step saved.")} />
        <TimelinePanel activity={data.activity} onAdd={body => save("activity", "POST", body, "Added to the timeline.")} />
      </div>
      <div className="crm-col">
        <section className="crm-panel"><h2>What they need</h2>
          {item.preferred_date && <p className="crm-meta">Preferred date: {item.preferred_date}</p>}
          <p className="crm-details">{item.details || "No details yet."}</p>
        </section>
        {data.photos.length > 0 && <section className="crm-panel"><h2>Photos ({data.photos.length})</h2>
          <div className="crm-photos">{data.photos.map(photo => <a key={photo.media_id} href={photo.url} target="_blank" rel="noopener noreferrer"><img src={photo.url} alt={"Photo from " + item.customer_name + ", " + saDateTime(photo.received_at)} loading="lazy" /></a>)}</div>
        </section>}
        <CustomerPanel data={data} enquiryId={item.id} onLinked={load} />
      </div>
    </div>
  </div>;
}

function BackLink() {
  return <p className="crm-back"><Link href="/admin/enquiries">← All enquiries</Link></p>;
}

function StagePanel({ item, stages, reasons, onSave }: { item: Enquiry; stages: string[]; reasons: string[]; onSave: (body: unknown) => Promise<boolean> }) {
  const [stage, setStage] = useState(item.status);
  const [reason, setReason] = useState(item.lost_reason || "");
  const [busy, setBusy] = useState(false);
  useEffect(() => { setStage(item.status); setReason(item.lost_reason || ""); }, [item.status, item.lost_reason]);
  const changed = stage !== item.status || (stage === "Lost" && reason !== item.lost_reason);
  return <section className="crm-panel"><h2>Stage</h2>
    <div className="crm-chip-row" role="radiogroup" aria-label="Pipeline stage">
      {stages.map(option => <button key={option} type="button" role="radio" aria-checked={stage === option} className={"crm-chip" + (stage === option ? " is-active" : "")} onClick={() => setStage(option)}>{option}</button>)}
    </div>
    {stage === "Lost" && <label className="crm-field">Why was it lost?<select value={reason} onChange={event => setReason(event.target.value)}><option value="">Choose a reason</option>{reasons.map(option => <option key={option}>{option}</option>)}</select></label>}
    {changed && <div className="crm-actions"><button type="button" className="crm-button crm-button-primary" disabled={busy || (stage === "Lost" && !reason)} onClick={async () => { setBusy(true); await onSave({ status: stage, lost_reason: reason }); setBusy(false); }}>{busy ? "Saving…" : "Save stage"}</button>
      <small className="crm-meta">The app suggests a next step for the new stage. You can change it below.</small></div>}
  </section>;
}

function NextStepPanel({ item, onSave }: { item: Enquiry; onSave: (body: unknown) => Promise<boolean> }) {
  const [step, setStep] = useState(item.next_step || "");
  const [when, setWhen] = useState(toLocalInput(item.next_step_at));
  const [busy, setBusy] = useState(false);
  useEffect(() => { setStep(item.next_step || ""); setWhen(toLocalInput(item.next_step_at)); }, [item.next_step, item.next_step_at]);
  async function submit(event: FormEvent) {
    event.preventDefault(); setBusy(true);
    await onSave({ next_step: step, next_step_at: fromLocalInput(when) });
    setBusy(false);
  }
  return <section className={"crm-panel" + (item.overdue ? " crm-panel-alert" : "")}><h2>Next step</h2>
    {item.next_step ? <p className="crm-next-now"><strong>{item.next_step}</strong>{item.next_step_at ? <> · {saDateTime(item.next_step_at)} ({relative(item.next_step_at)})</> : null}</p> : <p className="crm-meta">No next step set.</p>}
    <form className="crm-form crm-form-inline" onSubmit={submit}>
      <label className="crm-wide">What happens next<input value={step} onChange={event => setStep(event.target.value)} maxLength={200} placeholder="Send the quote" /></label>
      <label>By when<input type="datetime-local" value={when} onChange={event => setWhen(event.target.value)} /></label>
      <div className="crm-actions"><button className="crm-button crm-button-primary" disabled={busy}>{busy ? "Saving…" : "Save next step"}</button>
        {(item.next_step || item.next_step_at) && <button type="button" className="crm-link" disabled={busy} onClick={async () => { setBusy(true); await onSave({ next_step: "", next_step_at: null }); setBusy(false); }}>Clear</button>}</div>
    </form>
  </section>;
}

function TimelinePanel({ activity, onAdd }: { activity: Activity[]; onAdd: (body: unknown) => Promise<boolean> }) {
  const [kind, setKind] = useState("note");
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(event: FormEvent) {
    event.preventDefault(); setBusy(true);
    if (await onAdd({ kind, body })) setBody("");
    setBusy(false);
  }
  return <section className="crm-panel"><h2>Timeline</h2>
    <form className="crm-form crm-timeline-form" onSubmit={submit}>
      <div className="crm-chip-row" role="radiogroup" aria-label="Entry type">
        {[["note", "Note"], ["call", "Call"], ["whatsapp_out", "WhatsApp"], ["email", "Email"]].map(([value, label]) => <button key={value} type="button" role="radio" aria-checked={kind === value} className={"crm-chip" + (kind === value ? " is-active" : "")} onClick={() => setKind(value)}>{label}</button>)}
      </div>
      <textarea aria-label="What happened" rows={2} maxLength={4000} value={body} onChange={event => setBody(event.target.value)} placeholder={kind === "note" ? "Add a note" : "What was said (optional)"} />
      <div className="crm-actions"><button className="crm-button crm-button-dark" disabled={busy || (kind === "note" && body.trim().length < 2)}>{busy ? "Adding…" : "Add to timeline"}</button></div>
    </form>
    {activity.length === 0 ? <p className="crm-meta">Nothing on the timeline yet. Older enquiries start their timeline from today.</p>
      : <ol className="crm-timeline">{activity.map(entry => <li key={entry.id} className={"crm-entry crm-entry-" + entry.kind}>
          <div className="crm-entry-head"><strong>{activityLabel(entry.kind)}</strong><span>{saDateTime(entry.created_at)}{entry.created_by_name ? " · " + entry.created_by_name : ""}</span></div>
          {entry.body && <p>{entry.body}</p>}
          {entry.media_id && <a href={"/api/admin/media/" + encodeURIComponent(entry.media_id) + "/file"} target="_blank" rel="noopener noreferrer">View photo</a>}
        </li>)}</ol>}
  </section>;
}

function CustomerPanel({ data, enquiryId, onLinked }: { data: Detail; enquiryId: string; onLinked: () => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const customer = data.customer;
  async function link() {
    setBusy(true); setError("");
    try { await api("enquiries/" + encodeURIComponent(enquiryId) + "/convert-to-customer", { method: "POST", body: "{}" }); await onLinked(); }
    catch (e) { setError(e instanceof Error ? e.message : "The customer record could not be created."); }
    finally { setBusy(false); }
  }
  return <section className="crm-panel"><h2>Customer and quotes</h2>
    {customer ? <div className="crm-customer">
      <strong>{customer.display_name}</strong> <span className="crm-meta">{customer.customer_type}</span>
      <p className="crm-meta">{[customer.primary_phone, customer.primary_email, customer.service_address].filter(Boolean).join(" · ") || "No contact details on the customer record."}</p>
    </div> : <div>
      <p className="crm-meta">Not linked to a customer record yet. Linking finds a match by phone or email, or creates one, so you can quote.</p>
      <button type="button" className="crm-button" disabled={busy} onClick={() => void link()}>{busy ? "Linking…" : "Link to customer record"}</button>
      {error && <p className="crm-error" role="alert">{error}</p>}
    </div>}
    {data.quotes.length > 0 && <ul className="crm-quotes">{data.quotes.map(quote => <li key={quote.id}><Link href={"/admin/documents/" + encodeURIComponent(quote.id)}>{quote.reference}</Link> <span className="crm-meta">{quote.status} · {zar(quote.amount_cents)}</span></li>)}</ul>}
    {customer && <p className="crm-actions"><Link className="crm-button crm-button-primary" href="/admin/quotes">Go to quotations</Link></p>}
  </section>;
}
