// Free, rules-based reading of old NextGen Solar quotation and invoice text. Pure functions (no I/O) so they can be tested alone.

export type ImportLine = { description: string; quantity: number; unit: string; unit_price: number; total: number };
export type ImportData = {
  kind: "Quotation" | "Invoice";
  reference: string;
  issue_date: string; // YYYY-MM-DD or ""
  due_date: string;
  customer_name: string;
  phone: string;
  email: string;
  address: string;
  status: string;
  lines: ImportLine[];
  discount: number; // rand
  vat: number;
  total: number;
  notes: string;
  customer_id?: string; // owner picked an existing customer on the review screen
};
export type Parsed = { data: ImportData; confidence: number; warnings: string[] };

const OWN_PHONES = ["631387945", "627007509"];
const OWN_EMAIL = /nextgen|ngms|getmaintenance/i;
const MONEY = /(?:R\s?|ZAR\s?)?-?\d{1,3}(?:[  ,]\d{3})*[.,]\d{2}(?!\d)|(?:R\s?|ZAR\s?)-?\d+(?!\d|[.,]\d)/g;
const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

export const emptyData = (): ImportData => ({
  kind: "Quotation", reference: "", issue_date: "", due_date: "", customer_name: "", phone: "", email: "", address: "",
  status: "", lines: [], discount: 0, vat: 0, total: 0, notes: "",
});

/** "R 1 234,50", "R1,234.50", "1234.5" and similar to rand. NaN when it is not money. */
export function parseMoney(raw: string): number {
  let value = raw.replace(/ZAR|R| |\s/gi, "");
  const negative = value.startsWith("-");
  value = value.replace("-", "");
  const lastDot = value.lastIndexOf("."), lastComma = value.lastIndexOf(",");
  const decimalAt = Math.max(lastDot, lastComma);
  if (decimalAt >= 0 && value.length - decimalAt - 1 === 2) {
    value = value.slice(0, decimalAt).replace(/[.,]/g, "") + "." + value.slice(decimalAt + 1);
  } else value = value.replace(/[.,]/g, "");
  const number = Number(value);
  return Number.isFinite(number) ? (negative ? -number : number) : NaN;
}

function isoDate(day: number, month: number, year: number): string {
  if (year < 100) year += 2000;
  const date = new Date(Date.UTC(year, month - 1, day));
  if (year < 2000 || year > 2100 || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return "";
  return date.toISOString().slice(0, 10);
}
/** All dates in a piece of text as { iso, index }. South African order (day first). */
export function findDates(text: string): { iso: string; index: number }[] {
  const found: { iso: string; index: number }[] = [];
  const patterns: [RegExp, (m: RegExpExecArray) => string][] = [
    [/\b(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})\b/g, m => isoDate(+m[3], +m[2], +m[1])],
    [/\b(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})\b/g, m => isoDate(+m[1], +m[2], +m[3])],
    [/\b(\d{1,2})(?:st|nd|rd|th)?\s+([A-Za-z]{3,9})\.?,?\s+(\d{4})\b/g, m => {
      const month = MONTHS.indexOf(m[2].slice(0, 3).toLowerCase());
      return month < 0 ? "" : isoDate(+m[1], month + 1, +m[3]);
    }],
  ];
  for (const [pattern, build] of patterns) {
    let match: RegExpExecArray | null;
    while ((match = pattern.exec(text))) {
      const iso = build(match);
      if (iso && !found.some(f => Math.abs(f.index - match!.index) < 4)) found.push({ iso, index: match.index });
    }
  }
  return found.sort((a, b) => a.index - b.index);
}

export function digitsOnly(phone: string): string { return phone.replace(/\D/g, ""); }
function cleanPhone(raw: string): string {
  const digits = digitsOnly(raw);
  if (digits.startsWith("27") && digits.length === 11) return "0" + digits.slice(2);
  return digits;
}
function findCustomerPhone(text: string): string {
  for (const match of text.matchAll(/(?:\+?27|\b0)[\s-]?\(?\d{2}\)?[\s-]?\d{3}[\s-]?\d{4}\b/g)) {
    const digits = cleanPhone(match[0]);
    if (digits.length === 10 && !OWN_PHONES.some(own => digits.endsWith(own))) return digits;
  }
  return "";
}

const NAME_LABEL = /^(?:bill(?:ed)?\s*to|invoice\s*to|quote(?:d)?\s*(?:to|for)|prepared\s*for|customer(?:\s*name)?|client(?:\s*name)?|attention|attn|to)\s*[:\-]?\s*(.*)$/i;
const STOP_LINE = /(?:^|\s)(?:date|ref|reference|quote\s*(?:no|number)|invoice\s*(?:no|number)|tel|phone|cell|mobile|email|e-mail|address|description|qty|item)\b/i;

function findCustomer(lines: string[]): { name: string; address: string } {
  for (let i = 0; i < lines.length; i++) {
    const match = NAME_LABEL.exec(lines[i]);
    if (!match) continue;
    let name = match[1].trim();
    let next = i + 1;
    if (!name) { name = (lines[next] ?? "").trim(); next++; }
    name = name.replace(/\s{2,}.*$/, "").replace(/\b(?:tel|phone|cell|email|date)\b.*$/i, "").trim();
    if (name.length < 2 || name.length > 80 || /\d{5,}/.test(name) || OWN_EMAIL.test(name) || STOP_LINE.test(name) && name.length < 6) continue;
    const addressLines: string[] = [];
    for (let j = next; j < Math.min(next + 3, lines.length); j++) {
      const candidate = lines[j].trim();
      if (!candidate || /@|\bdescription\b|\bqty\b|^(?:tel|phone|cell|mobile|e-?mail)\b/i.test(candidate) || findCustomerPhone(candidate) && candidate.replace(/\D/g, "").length >= 9 && !/[A-Za-z]{3}/.test(candidate) || MONEY.test(candidate) || NAME_LABEL.test(candidate)) { MONEY.lastIndex = 0; break; }
      MONEY.lastIndex = 0;
      addressLines.push(candidate.replace(/^address\s*:?\s*/i, ""));
    }
    return { name, address: addressLines.join(", ").slice(0, 300) };
  }
  return { name: "", address: "" };
}

function findReference(text: string): string {
  const labelled = /(?:quote|quotation|invoice|inv|document|ref(?:erence)?)(?=[\s:#.])\s*(?:no\.?|number|#|ref)?\s*[:#\-]?\s*([A-Z0-9][A-Z0-9\-/]{2,30})/gi;
  let match: RegExpExecArray | null;
  while ((match = labelled.exec(text))) {
    // Step back so a word that was only a label (or "Invoice" itself) cannot swallow the next label.
    labelled.lastIndex = match.index + 1;
    if (/\d/.test(match[1]) && !/^\d{1,2}[-/]\d{1,2}[-/]\d{2,4}$/.test(match[1])) return match[1].replace(/[-/]+$/, "").toUpperCase();
  }
  const direct = /\b(?:QUOTE|QUO|QT|INV|NGS|NGMS|NGSMS)[-\s]?[A-Z0-9-]*\d[A-Z0-9-]*\b/i.exec(text);
  return direct ? direct[0].replace(/\s+/g, "-").toUpperCase() : "";
}

function detectKind(text: string): "Quotation" | "Invoice" {
  const head = text.slice(0, 500);
  const quote = head.search(/\bquot(?:e|ation)\b/i), invoice = head.search(/\binvoice\b|tax invoice/i);
  if (invoice >= 0 && (quote < 0 || invoice < quote)) return "Invoice";
  if (quote >= 0) return "Quotation";
  return (text.match(/\binvoice\b/gi)?.length ?? 0) > (text.match(/\bquot(?:e|ation)\b/gi)?.length ?? 0) ? "Invoice" : "Quotation";
}

const TOTAL_LABEL = /^(?:grand\s+)?total\b(?!\s*(?:excl|ex\b))|\btotal\s*(?:due|amount|payable|incl|inclusive|cost)\b|\bamount\s*due\b|\bquote\s*total\b/i;
const SUBTOTAL_LABEL = /\bsub\s*-?\s*total\b|\btotal\s*(?:excl|ex\b)/i;
const SKIP_ITEM = /\b(?:sub\s*-?\s*total|total|vat|tax|discount|deposit|balance|banking|bank|account|branch|payment|terms|valid|thank|capitec|reference)\b/i;
const HEADER = /\bdescription\b.*\b(?:qty|quantity|price|amount|total)\b|\bitem\b.*\b(?:qty|price|total)\b/i;

function moneyIn(line: string): number[] {
  const values: number[] = [];
  for (const match of line.matchAll(MONEY)) {
    const value = parseMoney(match[0]);
    if (Number.isFinite(value)) values.push(value);
  }
  return values;
}

function parseLine(line: string): ImportLine | null {
  const text = line.trim();
  if (text.length < 4 || SKIP_ITEM.test(text) || HEADER.test(text)) return null;
  const amounts = moneyIn(text);
  if (!amounts.length) return null;
  let description = text.replace(MONEY, " ").replace(/\s+/g, " ").trim();
  const total = amounts[amounts.length - 1];
  const unitPrice = amounts.length > 1 ? amounts[amounts.length - 2] : total;
  let quantity = 1;
  const leading = /^(\d+(?:[.,]\d+)?)\s*(?:x\s+|\s)(.+)$/i.exec(description);
  const trailing = /^(.+?)\s+(\d+(?:[.,]\d+)?)\s*(m²|m2|m|hrs?|hours?|days?|each|ea|no|units?|items?|panels?)?$/i.exec(description);
  let unit = "item";
  if (amounts.length > 1 && unitPrice > 0) {
    const ratio = total / unitPrice;
    quantity = Math.abs(ratio - Math.round(ratio * 100) / 100) < 0.001 ? Math.round(ratio * 100) / 100 : 1;
  }
  if (trailing && amounts.length > 1 && Number(trailing[2].replace(",", ".")) === quantity) { description = trailing[1].trim(); if (trailing[3]) unit = trailing[3].toLowerCase(); }
  else if (leading && amounts.length > 1 && Number(leading[1].replace(",", ".")) === quantity) description = leading[2].trim();
  description = description.replace(/[|:;\-–]+$/g, "").trim();
  if (!/[A-Za-z]{3}/.test(description) || description.length > 500) return null;
  if (amounts.length === 1) quantity = 1;
  return { description, quantity, unit, unit_price: unitPrice, total };
}

function amountOnLabelled(lines: string[], label: RegExp, take: "first" | "last" = "last"): number | null {
  const hits = lines.filter(l => label.test(l.trim())).map(l => moneyIn(l)).filter(a => a.length);
  if (!hits.length) return null;
  const pick = take === "first" ? hits[0] : hits[hits.length - 1];
  return pick[pick.length - 1];
}

export function parseText(raw: string): Parsed {
  const text = raw.replace(/\r/g, "").replace(/ /g, " ");
  const lines = text.split("\n").map(l => l.replace(/[ \t]+/g, " ").trim()).filter(Boolean);
  const data = emptyData();
  const warnings: string[] = [];

  data.kind = detectKind(text);
  data.reference = findReference(text);
  const dates = findDates(text);
  const dueLine = lines.find(l => /\bdue\b/i.test(l) && findDates(l).length);
  const issueLine = lines.find(l => /\b(?:date|issued)\b/i.test(l) && !/\bdue\b/i.test(l) && findDates(l).length);
  data.issue_date = (issueLine ? findDates(issueLine)[0].iso : dates[0]?.iso) ?? "";
  data.due_date = dueLine ? findDates(dueLine).slice(-1)[0].iso : "";
  const customer = findCustomer(lines);
  data.customer_name = customer.name; data.address = customer.address;
  data.phone = findCustomerPhone(text);
  data.email = (text.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi) ?? []).find(e => !OWN_EMAIL.test(e))?.toLowerCase() ?? "";

  data.lines = lines.map(parseLine).filter((l): l is ImportLine => !!l);
  const linesSum = Math.round(data.lines.reduce((s, l) => s + l.total, 0) * 100) / 100;
  data.discount = Math.abs(amountOnLabelled(lines, /\bdiscount\b/i) ?? 0);
  data.vat = amountOnLabelled(lines, /\b(?:vat|tax)\b(?!\s*(?:no|number|reg))/i) ?? 0;
  const stated = amountOnLabelled(lines.filter(l => !SUBTOTAL_LABEL.test(l)), TOTAL_LABEL, "first");
  data.total = stated ?? Math.round((linesSum - data.discount + data.vat) * 100) / 100;

  const lower = text.toLowerCase();
  const balance = amountOnLabelled(lines, /\b(?:balance|amount)\s*due\b/i);
  const paid = /\bpaid\s*in\s*full\b|\bpayment\s*received\b|\bstatus\s*:?\s*paid\b|\bpaid\b(?!\s*(?:to|by|on|before))/.test(lower) && !/\bunpaid\b|\bto\s*be\s*paid\b/.test(lower);
  if (data.kind === "Invoice") data.status = paid || balance === 0 ? "Paid" : "Sent";
  else data.status = /\baccepted\b/.test(lower) ? "Accepted" : "";

  // Confidence: each thing found adds points; lines that add up to the total are the strongest check.
  let confidence = 0;
  if (data.reference) confidence += 15; else warnings.push("No reference number found.");
  if (data.issue_date) confidence += 15; else warnings.push("No date found.");
  if (data.customer_name) confidence += 20; else warnings.push("No customer name found.");
  if (stated !== null) confidence += 15; else warnings.push("No total found; using the lines.");
  if (data.lines.length) confidence += 15; else warnings.push("No line items found.");
  const reconciles = data.lines.length > 0 && Math.abs(linesSum - data.discount + data.vat - data.total) <= 1;
  if (reconciles) confidence += 20; else if (data.lines.length) warnings.push("Line items do not add up to the total.");
  return { data, confidence, warnings };
}

/** True when the lines, discount and VAT add up to the total (within R1). */
export function reconciles(data: ImportData): boolean {
  const sum = data.lines.reduce((s, l) => s + l.total, 0);
  return data.lines.length > 0 && Math.abs(sum - data.discount + data.vat - data.total) <= 1;
}

const STATUSES_QUOTE = ["Draft", "Sent", "Accepted", "Declined", "Expired", "Cancelled"];
const STATUSES_INVOICE = ["Draft", "Sent", "Overdue", "Paid", "Cancelled"];
export const importStatuses = (kind: string) => kind === "Invoice" ? STATUSES_INVOICE : STATUSES_QUOTE;

/** Old quotations that nobody answered should not appear on the dashboard as new follow-ups. */
export function defaultStatus(data: ImportData, today = new Date()): string {
  if (data.status && importStatuses(data.kind).includes(data.status)) return data.status;
  if (data.kind === "Invoice") return "Sent";
  const old = data.issue_date && (today.getTime() - Date.parse(data.issue_date)) / 86400000 > 30;
  return old ? "Expired" : "Sent";
}

const num = (value: unknown, fallback = 0) => { const n = Number(value); return Number.isFinite(n) ? Math.round(n * 100) / 100 : fallback; };
const str = (value: unknown, max: number) => typeof value === "string" ? value.trim().slice(0, max) : "";
const isoOrEmpty = (value: unknown) => { const s = str(value, 10); return /^\d{4}-\d\d-\d\d$/.test(s) && !Number.isNaN(Date.parse(s)) ? s : ""; };

/** Cleans anything coming from the review form or the AI into a safe ImportData. */
export function sanitize(input: Record<string, unknown>): ImportData {
  const lines = (Array.isArray(input.lines) ? input.lines : []).slice(0, 100).map(item => {
    const l = (item ?? {}) as Record<string, unknown>;
    const quantity = Math.max(0, num(l.quantity, 1)) || 1;
    const unit_price = Math.max(0, num(l.unit_price));
    const total = l.total === undefined || l.total === "" ? Math.round(quantity * unit_price * 100) / 100 : Math.max(0, num(l.total));
    return { description: str(l.description, 500), quantity, unit: str(l.unit, 40) || "item", unit_price, total };
  }).filter(l => l.description);
  const kind = input.kind === "Invoice" ? "Invoice" : "Quotation";
  const customerId = str(input.customer_id, 36);
  return {
    kind, reference: str(input.reference, 40).toUpperCase(), issue_date: isoOrEmpty(input.issue_date), due_date: isoOrEmpty(input.due_date),
    customer_name: str(input.customer_name, 180), phone: cleanPhone(str(input.phone, 40)), email: str(input.email, 254).toLowerCase(),
    address: str(input.address, 500), status: str(input.status, 30), lines,
    discount: Math.max(0, num(input.discount)), vat: Math.max(0, num(input.vat)), total: Math.max(0, num(input.total)),
    notes: str(input.notes, 2000), ...(customerId ? { customer_id: customerId } : {}),
  };
}

/** Same scoring for data that did not come from the rules reader (AI or hand-typed). */
export function scoreData(data: ImportData): { confidence: number; warnings: string[] } {
  const warnings: string[] = [];
  let confidence = 0;
  if (data.reference) confidence += 15; else warnings.push("No reference number found.");
  if (data.issue_date) confidence += 15; else warnings.push("No date found.");
  if (data.customer_name) confidence += 20; else warnings.push("No customer name found.");
  if (data.total > 0) confidence += 15; else warnings.push("No total found.");
  if (data.lines.length) confidence += 15; else warnings.push("No line items found.");
  if (reconciles(data)) confidence += 20; else if (data.lines.length) warnings.push("Line items do not add up to the total.");
  return { confidence, warnings };
}
