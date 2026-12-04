"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";
import ClaimFields, { Claim } from "@/components/ClaimForm";
import { CLAIM_STATUSES, zar } from "@/lib/catalog";
import "./quoting.css";

type Customer = { id: string; display_name: string; primary_phone: string };
async function getJson(response: Response) {
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new Error(data?.error || "The request could not be completed.");
  return data;
}

export default function ClaimsClient() {
  const router = useRouter();
  const [claims, setClaims] = useState<Claim[] | null>(null);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [customerId, setCustomerId] = useState("");
  const [creating, setCreating] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");

  useEffect(() => {
    Promise.all([fetch("/api/admin/claims", { cache: "no-store" }).then(getJson), fetch("/api/admin/customers", { cache: "no-store" }).then(getJson)])
      .then(([a, b]) => { setClaims(a.items); setCustomers(b.items); })
      .catch(e => { setClaims([]); setError(e.message); });
  }, []);

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true); setError("");
    try {
      const body = Object.fromEntries(new FormData(event.currentTarget));
      const data = await getJson(await fetch("/api/admin/claims", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }));
      router.push("/admin/claims/" + data.item.id);
    } catch (e) { setError((e as Error).message); setBusy(false); }
  }

  const term = search.trim().toLowerCase();
  const visible = (claims ?? []).filter(c => (!status || c.status === status) &&
    (!term || [c.reference, c.customer_name, c.insurer, c.claim_number, c.property_address].join(" ").toLowerCase().includes(term)));

  return <div className="admin-page">
    <div className="admin-page-top">
      <div><p className="eyebrow">NEXTGEN SOLAR / INSURANCE</p><h1>INSURANCE CLAIMS</h1><p>Track claims, damage photos, quotations and claim reports.</p></div>
      <button type="button" className="button button-orange" onClick={() => setCreating(v => !v)}>{creating ? "Close form" : "+ New claim"}</button>
    </div>
    {error && <p className="action-result action-result-error" role="alert">{error}</p>}
    {creating && <section className="action-panel">
      <strong>New insurance claim</strong>
      <form className="admin-form-grid" onSubmit={create}>
        <label className="admin-form-wide">Customer<select name="customer_id" value={customerId} onChange={e => setCustomerId(e.target.value)}>
          <option value="">New customer (enter below)</option>{customers.map(c => <option key={c.id} value={c.id}>{c.display_name} · {c.primary_phone || "No phone"}</option>)}
        </select></label>
        {!customerId && <>
          <label>New customer name<input name="new_customer_name" required maxLength={180}/></label>
          <label>New customer phone<input name="new_customer_phone" type="tel" maxLength={40}/></label>
        </>}
        <ClaimFields/>
        <div className="admin-form-wide form-actions"><button className="button button-orange" disabled={busy}>{busy ? "Saving…" : "Save claim"}</button></div>
      </form>
    </section>}
    <section className="data-panel mt-5">
      <div className="data-toolbar">
        <div><strong>Claim register</strong><small>{claims ? visible.length + " claims" : "Loading…"}</small></div>
        <select aria-label="Filter by status" value={status} onChange={e => setStatus(e.target.value)}><option value="">All statuses</option>{CLAIM_STATUSES.map(s => <option key={s}>{s}</option>)}</select>
        <input aria-label="Search claims" placeholder="Search claim, customer, insurer…" value={search} onChange={e => setSearch(e.target.value)}/>
      </div>
      {!claims ? <p className="table-empty">Loading claims…</p> : !visible.length ? <p className="table-empty">No claims found.</p> :
        <div className="table-scroll"><table>
          <thead><tr><th>Reference</th><th>Customer</th><th>Insurer</th><th>Claim no.</th><th>Damage</th><th>Quote</th><th>Status</th><th>Open</th></tr></thead>
          <tbody>{visible.map(c => <tr key={String(c.id)}>
            <td>{c.reference}</td><td>{c.customer_name}</td><td>{c.insurer}</td><td>{c.claim_number || "—"}</td><td>{c.damage_type}</td>
            <td>{c.quote_reference ? <>{c.quote_reference}<br/>{zar(c.quote_cents)}</> : "—"}</td><td>{c.status}</td>
            <td><Link className="button button-small button-orange" href={"/admin/claims/" + c.id}>Open</Link></td>
          </tr>)}</tbody>
        </table></div>}
    </section>
  </div>;
}
