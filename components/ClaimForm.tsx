import { CLAIM_STATUSES, DAMAGE_TYPES } from "@/lib/catalog";

export type Claim = Record<string, string | number | null>;

// Field groups shared by the new-claim and edit-claim forms.
export default function ClaimFields({ claim = {} }: { claim?: Claim }) {
  const value = (key: string) => String(claim[key] ?? "");
  const money = (key: string) => claim[key] ? (Number(claim[key]) / 100).toFixed(2) : "";
  const input = (label: string, name: string, max: number, type = "text", required = false) =>
    <label>{label}<input name={name} type={type} maxLength={max} required={required} defaultValue={value(name)}/></label>;
  return <>
    {input("Insurer", "insurer", 180, "text", true)}
    {input("Claim number", "claim_number", 100)}
    {input("Policy number", "policy_number", 100)}
    <label>Status<select name="status" defaultValue={value("status") || "New"}>{CLAIM_STATUSES.map(s => <option key={s}>{s}</option>)}</select></label>
    <label className="admin-form-wide">Property address<input name="property_address" maxLength={500} defaultValue={value("property_address")}/></label>
    {input("Assessor name", "assessor_name", 180)}
    {input("Assessor phone", "assessor_phone", 40, "tel")}
    {input("Assessor email", "assessor_email", 254, "email")}
    <label>Damage type<select name="damage_type" defaultValue={value("damage_type") || "Other"}>{DAMAGE_TYPES.map(s => <option key={s}>{s}</option>)}</select></label>
    {input("Incident date", "incident_date", 10, "date")}
    {input("Assessment date", "assessment_date", 10, "date")}
    <label>Excess (R)<input name="excess" type="number" min="0" step="0.01" defaultValue={money("excess_cents")}/></label>
    <label>Approved amount (R)<input name="approved_amount" type="number" min="0" step="0.01" defaultValue={money("approved_cents")}/></label>
    <label className="admin-form-wide">Damage description<textarea name="damage_description" rows={3} maxLength={4000} defaultValue={value("damage_description")}/></label>
    <label className="admin-form-wide">Cause and findings (shown on the report)<textarea name="cause_findings" rows={3} maxLength={4000} defaultValue={value("cause_findings")}/></label>
    <label className="admin-form-wide">Internal notes (not on the report)<textarea name="notes" rows={2} maxLength={4000} defaultValue={value("notes")}/></label>
  </>;
}
