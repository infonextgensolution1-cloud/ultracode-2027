// Shared by the admin screens and the server. Keep free of server-only imports.
export const QUOTE_SERVICES = [
  "Solar Panel Cleaning", "Painting", "Waterproofing", "Paving", "Plumbing", "Electrical",
  "Pool Fibre Lining", "High-Pressure Cleaning", "Rubble Removal", "Steelwork & Welding",
  "Handyman Services", "Subcontractor Work", "Body Corporate Maintenance", "Property Maintenance", "General",
];
export const CLAIM_STATUSES = ["New", "Assessment booked", "Quote submitted", "Approved", "Declined", "In progress", "Completed", "Paid", "Closed"];
export const DAMAGE_TYPES = ["Storm", "Burst geyser", "Water leak", "Fire", "Impact", "Break-in", "Power surge", "Other"];
export const CLAIM_PHOTO_STAGES = [
  { key: "damage", label: "Damage" },
  { key: "during", label: "During repair" },
  { key: "repaired", label: "Repaired" },
  { key: "document", label: "Documents" },
] as const;

export type PriceItem = {
  id: string; service: string; name: string; unit: string; note: string;
  rate_low_cents: number; rate_high_cents: number; min_quantity: number; is_active: number;
};
export type ServiceMaterial = {
  id: string; service: string; name: string; unit: string; note: string; unit_cost_cents: number; is_active: number;
};
export type QuoteLineDraft = { description: string; quantity: string; unit: string; unit_price: string; service?: string };
export type QuoteCosts = { labourHours: string; labourRate: string; transport: string };
export const emptyCosts = (): QuoteCosts => ({ labourHours: "", labourRate: "", transport: "" });
export type BuyingItem = { name: string; unit: string; quantity: number; unit_cost: number };

export const emptyQuoteLine = (): QuoteLineDraft => ({ description: "", quantity: "1", unit: "item", unit_price: "" });
export const zar = (cents: unknown) =>
  new Intl.NumberFormat("en-ZA", { style: "currency", currency: "ZAR" }).format(Number(cents || 0) / 100);
