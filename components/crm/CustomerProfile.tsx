"use client";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { zar } from "@/lib/catalog";
import { CONTACT_CHANNELS, CONTACT_ROLES, CUSTOMER_TYPES, PROPERTY_TYPES, propertyLine } from "@/lib/customer-crm";
import { api, saDateTime, stageClass, telUrl } from "./shared";
import "./crm.css";

type R = Record<string, unknown>;
type Property = { id: string; label: string; address: string; suburb: string; property_type: string; panel_count: number | null; roof_type: string; storeys: number | null; units: number | null; has_pool: number; access_notes: string | null; archived: number };
type Contact = { id: string; name: string; role: string; phone: string; email: string; is_primary: number };
type Profile = {
  customer: { id: string; display_name: string; customer_type: string; primary_phone: string; primary_email: string; billing_address: string; preferred_channel: string; first_source: string; notes: string | null; created_at: string };
  properties: Property[]; contacts: Contact[];
  enquiries: R[]; quotes: R[]; invoices: R[]; jobs: R[]; owed_cents: number;
};

const s = (v: unknown) => (v === null || v === undefined ? "" : String(v));
const day = (v: unknown) => (v ? s(v).slice(0, 10) : "—");

export default function CustomerProfile({ id }: { id: string }) {
  const [data, setData] = useState<Profile | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const path = "customers/" + encodeURIComponent(id);
  const load = useCallback(async () => {
    try { setData(await api<Profile>(path + "/profile")); setError(""); }
    catch (e) { setError(e instanceof Error ? e.message : "The customer could not be loaded."); }
  }, [path]);
  useEffect(() => { void load(); }, [load]);

  async function save(action: string, method: "PATCH" | "POST" | "DELETE", body: unknown, done: string) {
    setError(""); setNotice("");
    try { setData(await api<Profile>(path + "/" + action, { method, body: JSON.stringify(body ?? {}) })); setNotice(done); return true; }
    catch (e) { setError(e instanceof Error ? e.message : "That could not be saved."); return false; }
  }

  const back = <p className="crm-back"><Link href="/admin/customers">← All customers</Link></p>;
  if (!data) return <div className="admin-page crm">{back}{error ? <p className="crm-error" role="alert">{error}</p> : <p className="crm-empty" role="status">Loading customer…</p>}</div>;
  const c = data.customer;
  const names = new Map(data.properties.map(p => [p.id, propertyLine(p)]));

  return <div className="admin-page crm">
    {back}
    <header className="crm-detail-head">
      <p className="eyebrow">{c.customer_type}{c.first_source ? " · first came from " + c.first_source : ""} · customer since {day(c.created_at)}</p>
      <h1>{c.display_name}</h1>
      <div className="crm-tags">
        {data.owed_cents > 0 ? <span className="crm-flag crm-flag-overdue">Owes {zar(data.owed_cents)}</span> : <span className="crm-stage">Nothing owed</span>}
        {c.preferred_channel && <span className="crm-stage">Prefers {c.preferred_channel}</span>}
      </div>
      <div className="crm-contact">
        {c.primary_phone && <a className="crm-button" href={telUrl(c.primary_phone)}>Call {c.primary_phone}</a>}
        {c.primary_email && <a className="crm-button" href={"mailto:" + c.primary_email}>Email</a>}
      </div>
    </header>
    {notice && <p className="crm-notice" role="status">{notice}</p>}
    {error && <p className="crm-error" role="alert">{error}</p>}

    <div className="crm-detail-grid">
      <div className="crm-col">
        <PropertiesPanel properties={data.properties} onSave={save} />
        <HistoryPanel title="Enquiries" empty="No enquiries linked yet." rows={data.enquiries.map(e => ({
          key: s(e.id), href: "/admin/enquiries/" + encodeURIComponent(s(e.id)), title: s(e.reference) + " · " + s(e.service),
          meta: [names.get(s(e.property_id)) || s(e.area), day(e.created_at)].filter(Boolean).join(" · "), badge: s(e.status), badgeClass: stageClass(s(e.status)),
        }))} />
        <HistoryPanel title="Quotes" empty="No quotes yet." rows={data.quotes.map(q => ({
          key: s(q.id), href: "/admin/documents/" + encodeURIComponent(s(q.id)), title: s(q.reference), meta: zar(Number(q.amount_cents)) + " · " + day(q.issue_date), badge: s(q.status),
        }))} />
        <HistoryPanel title="Jobs" empty="No jobs yet." rows={data.jobs.map(j => ({
          key: s(j.id), href: "/admin/job-photos/" + encodeURIComponent(s(j.id)), title: s(j.reference) + " · " + s(j.service),
          meta: j.scheduled_start ? "Booked " + saDateTime(j.scheduled_start) : s(j.area), badge: s(j.status),
        }))} />
        <HistoryPanel title="Invoices" empty="No invoices yet." rows={data.invoices.map(i => {
          const balance = Number(i.amount_cents) - Number(i.paid_cents);
          return { key: s(i.id), href: "/admin/documents/" + encodeURIComponent(s(i.id)), title: s(i.reference),
            meta: zar(Number(i.amount_cents)) + (balance > 0 && ["Sent", "Overdue"].includes(s(i.status)) ? " · " + zar(balance) + " still to pay" : "") + " · due " + day(i.due_date), badge: s(i.status) };
        })} />
      </div>
      <div className="crm-col">
        <DetailsPanel customer={c} onSave={body => save("details", "PATCH", body, "Customer details saved.")} />
        <ContactsPanel contacts={data.contacts} onSave={save} />
        <section className="crm-panel"><h2>Portal</h2><p className="crm-meta">Portal links are made and revoked on the <Link href="/admin/customers">customer list</Link>.</p></section>
      </div>
    </div>
  </div>;
}

type Saver = (action: string, method: "PATCH" | "POST" | "DELETE", body: unknown, done: string) => Promise<boolean>;

function HistoryPanel({ title, empty, rows }: { title: string; empty: string; rows: { key: string; href: string; title: string; meta: string; badge: string; badgeClass?: string }[] }) {
  return <section className="crm-panel"><h2>{title} <span className="crm-meta">({rows.length})</span></h2>
    {rows.length === 0 ? <p className="crm-meta">{empty}</p> : <ul className="crm-list">{rows.map(r => <li key={r.key}>
      <div><Link href={r.href}><strong>{r.title}</strong></Link><span className="crm-meta">{r.meta}</span></div>
      <span className={r.badgeClass || "crm-stage"}>{r.badge}</span>
    </li>)}</ul>}
  </section>;
}

function DetailsPanel({ customer, onSave }: { customer: Profile["customer"]; onSave: (body: unknown) => Promise<boolean> }) {
  const [editing, setEditing] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const f = new FormData(event.currentTarget);
    if (await onSave(Object.fromEntries(f.entries()))) setEditing(false);
  }
  if (!editing) return <section className="crm-panel"><div className="crm-panel-head"><h2>Details</h2><button type="button" className="crm-button" onClick={() => setEditing(true)}>Edit</button></div>
    <dl className="crm-facts">
      <dt>Phone</dt><dd>{customer.primary_phone || "—"}</dd>
      <dt>Email</dt><dd>{customer.primary_email || "—"}</dd>
      <dt>Billing address</dt><dd>{customer.billing_address || "—"}</dd>
      <dt>Notes</dt><dd>{customer.notes || "—"}</dd>
    </dl></section>;
  return <section className="crm-panel"><h2>Edit details</h2>
    <form className="crm-form" onSubmit={submit}>
      <label>Name<input name="display_name" required minLength={2} maxLength={180} defaultValue={customer.display_name} /></label>
      <label>Type<select name="customer_type" defaultValue={customer.customer_type}>{CUSTOMER_TYPES.map(t => <option key={t}>{t}</option>)}</select></label>
      <label>Phone<input name="primary_phone" type="tel" maxLength={40} defaultValue={customer.primary_phone} /></label>
      <label>Email<input name="primary_email" type="email" maxLength={254} defaultValue={customer.primary_email} /></label>
      <label>Billing address<input name="billing_address" maxLength={500} defaultValue={customer.billing_address} /></label>
      <label>Prefers to be contacted by<select name="preferred_channel" defaultValue={customer.preferred_channel}>{CONTACT_CHANNELS.map(t => <option key={t} value={t}>{t || "No preference"}</option>)}</select></label>
      <label>Notes<textarea name="notes" rows={3} maxLength={8000} defaultValue={customer.notes ?? ""} /></label>
      <p className="crm-actions"><button className="crm-button crm-button-primary">Save</button><button type="button" className="crm-button" onClick={() => setEditing(false)}>Cancel</button></p>
    </form></section>;
}

function PropertyForm({ property, onSubmit, onCancel }: { property?: Property; onSubmit: (body: unknown) => Promise<boolean>; onCancel: () => void }) {
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const f = new FormData(event.currentTarget);
    const body: R = Object.fromEntries(f.entries());
    body.has_pool = f.get("has_pool") === "on";
    await onSubmit(body);
  }
  return <form className="crm-form" onSubmit={submit}>
    <label>Label<input name="label" maxLength={160} placeholder="Unit 12, the complex name" defaultValue={property?.label ?? ""} /></label>
    <label>Street address<input name="address" maxLength={500} defaultValue={property?.address ?? ""} /></label>
    <label>Suburb<input name="suburb" maxLength={160} placeholder="Strand" defaultValue={property?.suburb ?? ""} /></label>
    <label>Type<select name="property_type" defaultValue={property?.property_type ?? "House"}>{PROPERTY_TYPES.map(t => <option key={t}>{t}</option>)}</select></label>
    <div className="crm-form-row">
      <label>Solar panels<input name="panel_count" inputMode="numeric" pattern="[0-9]*" defaultValue={s(property?.panel_count)} /></label>
      <label>Storeys<input name="storeys" inputMode="numeric" pattern="[0-9]*" defaultValue={s(property?.storeys)} /></label>
      <label>Units<input name="units" inputMode="numeric" pattern="[0-9]*" defaultValue={s(property?.units)} /></label>
    </div>
    <label>Roof type<input name="roof_type" maxLength={80} placeholder="IBR, tile, flat concrete" defaultValue={property?.roof_type ?? ""} /></label>
    <label className="crm-check"><input type="checkbox" name="has_pool" defaultChecked={Boolean(property?.has_pool)} /> Has a pool</label>
    <label>Access notes<textarea name="access_notes" rows={2} maxLength={4000} placeholder="Parking, dogs, who holds the key. No gate or alarm codes." defaultValue={property?.access_notes ?? ""} /></label>
    <p className="crm-actions"><button className="crm-button crm-button-primary">Save property</button><button type="button" className="crm-button" onClick={onCancel}>Cancel</button></p>
  </form>;
}

function PropertiesPanel({ properties, onSave }: { properties: Property[]; onSave: Saver }) {
  const [editing, setEditing] = useState<string | null>(null);
  const [showArchived, setShowArchived] = useState(false);
  const active = properties.filter(p => !Number(p.archived));
  const archived = properties.filter(p => Number(p.archived));
  const list = showArchived ? properties : active;
  return <section className="crm-panel"><div className="crm-panel-head"><h2>Properties <span className="crm-meta">({active.length})</span></h2>
    {editing === null && <button type="button" className="crm-button" onClick={() => setEditing("new")}>+ Property</button>}</div>
    {editing === "new" && <PropertyForm onCancel={() => setEditing(null)} onSubmit={async body => { const ok = await onSave("properties", "POST", body, "Property added."); if (ok) setEditing(null); return ok; }} />}
    {list.length === 0 && editing !== "new" && <p className="crm-meta">No properties yet. Add the site where the work happens.</p>}
    <ul className="crm-list">{list.map(p => <li key={p.id} className={Number(p.archived) ? "is-archived" : ""}>
      {editing === p.id ? <PropertyForm property={p} onCancel={() => setEditing(null)} onSubmit={async body => { const ok = await onSave("properties/" + p.id, "PATCH", body, "Property saved."); if (ok) setEditing(null); return ok; }} />
        : <><div><strong>{propertyLine(p)}</strong>
          <span className="crm-meta">{[p.property_type, p.panel_count ? p.panel_count + " panels" : "", p.roof_type, p.storeys ? p.storeys + " storeys" : "", p.units ? p.units + " units" : "", Number(p.has_pool) ? "pool" : ""].filter(Boolean).join(" · ")}</span>
          {p.access_notes && <span className="crm-meta">Access: {p.access_notes}</span>}</div>
          <span className="crm-row-actions">
            {!Number(p.archived) && <button type="button" className="crm-link" onClick={() => setEditing(p.id)}>Edit</button>}
            <button type="button" className="crm-link" onClick={() => void onSave("properties/" + p.id, "PATCH", { archived: !Number(p.archived) }, Number(p.archived) ? "Property restored." : "Property archived. Old enquiries and quotes keep it.")}>{Number(p.archived) ? "Restore" : "Archive"}</button>
          </span></>}
    </li>)}</ul>
    {archived.length > 0 && <button type="button" className="crm-link" onClick={() => setShowArchived(v => !v)}>{showArchived ? "Hide archived" : "Show " + archived.length + " archived"}</button>}
  </section>;
}

function ContactsPanel({ contacts, onSave }: { contacts: Contact[]; onSave: Saver }) {
  const [editing, setEditing] = useState<string | null>(null);
  function form(contact?: Contact) {
    async function submit(event: FormEvent<HTMLFormElement>) {
      event.preventDefault();
      const f = new FormData(event.currentTarget);
      const body: R = Object.fromEntries(f.entries());
      body.is_primary = f.get("is_primary") === "on";
      const ok = contact ? await onSave("contacts/" + contact.id, "PATCH", body, "Contact saved.") : await onSave("contacts", "POST", body, "Contact added.");
      if (ok) setEditing(null);
    }
    return <form className="crm-form" onSubmit={submit}>
      <label>Name<input name="name" required minLength={2} maxLength={160} defaultValue={contact?.name ?? ""} /></label>
      <label>Role<select name="role" defaultValue={contact?.role ?? "Trustee"}>{CONTACT_ROLES.map(r => <option key={r}>{r}</option>)}</select></label>
      <label>Phone<input name="phone" type="tel" maxLength={40} defaultValue={contact?.phone ?? ""} /></label>
      <label>Email<input name="email" type="email" maxLength={254} defaultValue={contact?.email ?? ""} /></label>
      <label className="crm-check"><input type="checkbox" name="is_primary" defaultChecked={Boolean(contact?.is_primary)} /> Main contact</label>
      <p className="crm-actions"><button className="crm-button crm-button-primary">Save contact</button><button type="button" className="crm-button" onClick={() => setEditing(null)}>Cancel</button></p>
    </form>;
  }
  return <section className="crm-panel"><div className="crm-panel-head"><h2>Contact people</h2>
    {editing === null && <button type="button" className="crm-button" onClick={() => setEditing("new")}>+ Contact</button>}</div>
    {editing === "new" && form()}
    {contacts.length === 0 && editing !== "new" && <p className="crm-meta">Add trustees, caretakers or an accounts person for body corporates and businesses.</p>}
    <ul className="crm-list">{contacts.map(c => <li key={c.id}>
      {editing === c.id ? form(c) : <><div><strong>{c.name}</strong>{Number(c.is_primary) ? <span className="crm-stage">Main</span> : null}
        <span className="crm-meta">{[c.role, c.phone, c.email].filter(Boolean).join(" · ")}</span></div>
        <span className="crm-row-actions">
          {c.phone && <a className="crm-link" href={telUrl(c.phone)}>Call</a>}
          <button type="button" className="crm-link" onClick={() => setEditing(c.id)}>Edit</button>
          <button type="button" className="crm-link" onClick={() => { if (window.confirm("Remove " + c.name + " as a contact?")) void onSave("contacts/" + c.id, "DELETE", {}, "Contact removed."); }}>Remove</button>
        </span></>}
    </li>)}</ul>
  </section>;
}
