"use client";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { api } from "./shared";

const SERVICES = [
  "Solar panel cleaning", "Painting", "Waterproofing", "Paving", "Plumbing", "Electrical", "Pool fibre lining",
  "High-pressure cleaning", "Rubble removal", "Steelwork and welding", "Handyman", "Other",
];
const SOURCES: [string, string][] = [["phone", "Phone call"], ["walk-in", "Walk-in"], ["email", "Email"], ["referral", "Referral"]];

/** Five fields for a phone call, walk-in or email. Opens the new enquiry when saved. */
export default function QuickAddForm({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const contact = String(form.get("contact") ?? "").trim();
    setBusy(true); setError("");
    try {
      const data = await api<{ item: { id: string } }>("enquiries/quick-add", {
        method: "POST",
        body: JSON.stringify({
          customer_name: form.get("customer_name"),
          phone: contact.includes("@") ? "" : contact,
          email: contact.includes("@") ? contact : "",
          service: form.get("service"),
          area: form.get("area"),
          details: form.get("details"),
          source: form.get("source"),
        }),
      });
      router.push("/admin/enquiries/" + encodeURIComponent(data.item.id));
    } catch (e) {
      setError(e instanceof Error ? e.message : "The enquiry could not be saved.");
      setBusy(false);
    }
  }

  return <section className="crm-panel crm-quick-add" aria-labelledby="quick-add-title">
    <div className="crm-panel-head"><h2 id="quick-add-title">Add an enquiry</h2><button type="button" className="crm-link" onClick={onClose}>Close</button></div>
    <form onSubmit={submit} className="crm-form">
      <label>Name<input name="customer_name" required minLength={2} maxLength={160} autoComplete="off" /></label>
      <label>Phone or email<input name="contact" required maxLength={254} inputMode="tel" autoComplete="off" placeholder="063 000 0000" /></label>
      <label>Service<select name="service" required defaultValue="">{[<option key="" value="" disabled>Choose a service</option>, ...SERVICES.map(service => <option key={service}>{service}</option>)]}</select></label>
      <label>Suburb<input name="area" maxLength={160} autoComplete="off" placeholder="Strand" /></label>
      <label className="crm-wide">What they need<textarea name="details" rows={3} maxLength={8000} placeholder="Roof size, panel count, when they want it done…" /></label>
      <fieldset className="crm-wide crm-chips"><legend>How it came in</legend>
        {SOURCES.map(([value, label], index) => <label key={value} className="crm-chip"><input type="radio" name="source" value={value} defaultChecked={index === 0} />{label}</label>)}
      </fieldset>
      {error && <p className="crm-error crm-wide" role="alert">{error}</p>}
      <div className="crm-wide crm-actions"><button className="crm-button crm-button-primary" disabled={busy}>{busy ? "Saving…" : "Save enquiry"}</button></div>
    </form>
  </section>;
}
