// Shared job numbers and Drive file names. A quotation, its invoices, job and photos carry one number.
export const quoteReference = (year: string, n: number) => `NGMS-QUO-${year}-${n}`;

/** "26-126" from any reference in the shared format, otherwise null (older QT-, INV- and imported numbers). */
export const jobNumber = (reference: string) => /^NGMS-(?:QUO-|INV-)?(\d{2}-\d+)(?:-DEP|-FINAL)?$/.exec(reference)?.[1] ?? null;

export function invoiceReference(quoteRef: string, stage: "deposit" | "balance" | "full"): string | null {
  const n = jobNumber(quoteRef);
  return n ? `NGMS-INV-${n}${stage === "deposit" ? "-DEP" : stage === "balance" ? "-FINAL" : ""}` : null;
}

const part = (value: string) => value.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^A-Za-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) || "Unnamed";

/** reference_Client_YYYY-MM-DD_Job */
export const baseName = (reference: string, client: string, date: string, job: string) => [reference, part(client), date.slice(0, 10), part(job)].join("_");

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const monthPath = (date: string) => [date.slice(0, 4), `${date.slice(5, 7)} ${MONTHS[Number(date.slice(5, 7)) - 1]}`];

const SERVICES: [RegExp, string][] = [
  [/solar|panel/i, "Solar Panel Cleaning"], [/paint/i, "Painting"], [/waterproof|damp/i, "Waterproofing"], [/pav/i, "Paving"],
  [/plumb|geyser|leak/i, "Plumbing"], [/electric|light|db board/i, "Electrical"], [/pool|fibre/i, "Pool Fibre Lining"],
  [/pressure|jet wash/i, "High-Pressure Cleaning"], [/rubble|waste/i, "Rubble Removal"], [/steel|weld/i, "Steelwork and Welding"],
];
export const serviceOf = (text: string) => SERVICES.find(([re]) => re.test(text))?.[1] || "General";
