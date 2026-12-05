import "server-only";
import { PDFDocument, rgb, StandardFonts, type PDFFont, type PDFPage } from "pdf-lib";
import { row } from "@/lib/server/db";
import { site } from "@/lib/office-site";
import { LOGO_DATA_URI } from "@/lib/logo";

type Row = Record<string, unknown>;
const BLACK = rgb(0.04, 0.04, 0.04), ORANGE = rgb(0.96, 0.49, 0.11), WHITE = rgb(1, 1, 1), GREY = rgb(0.45, 0.45, 0.45);
const money = (cents: unknown) => "R " + (Number(cents || 0) / 100).toFixed(2).replace(/\B(?=(\d{3})+\.)/g, " ");

/** The A4 quotation or invoice, with the same content as the on-screen document. */
export async function buildDocumentPdf(doc: Row, lines: Row[]): Promise<Buffer> {
  const [customer, paid, claim] = await Promise.all([
    row("SELECT * FROM customers WHERE id=? LIMIT 1", [doc.customer_id]),
    row("SELECT COALESCE(SUM(amount_cents),0) AS total FROM invoice_payments WHERE document_id=?", [doc.id]),
    row("SELECT * FROM insurance_claims WHERE quote_document_id IN (?,?) LIMIT 1", [doc.id, doc.source_document_id ?? doc.id]),
  ]);
  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica), bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  // The built-in fonts only cover Western European characters.
  const safe = (value: unknown) => String(value ?? "").replace(/\s+/g, " ").replace(/[^\x20-\x7e\xa0-\xff\u2013\u2014\u2018\u2019\u201c\u201d\u2022]/g, "?");
  let page: PDFPage = pdf.addPage([595, 842]);
  let y = 842;
  const text = (value: unknown, x: number, at: number, size = 10, face: PDFFont = font, color = BLACK) => page.drawText(safe(value), { x, y: at, size, font: face, color });
  const right = (value: string, edge: number, at: number, size = 10, face: PDFFont = font, color = BLACK) => text(value, edge - face.widthOfTextAtSize(safe(value), size), at, size, face, color);
  const room = (height: number) => { if (y - height < 50) { page = pdf.addPage([595, 842]); y = 790; } };
  const wrap = (value: unknown, width: number, size = 10): string[] => {
    const out: string[] = [];
    for (const raw of String(value ?? "").split(/\r?\n/)) {
      let current = "";
      for (let word of safe(raw).split(" ")) {
        while (font.widthOfTextAtSize(word, size) > width) {
          let cut = word.length - 1;
          while (cut > 1 && font.widthOfTextAtSize(word.slice(0, cut), size) > width) cut--;
          if (current) { out.push(current); current = ""; }
          out.push(word.slice(0, cut)); word = word.slice(cut);
        }
        const next = current ? current + " " + word : word;
        if (font.widthOfTextAtSize(next, size) > width) { out.push(current); current = word; } else current = next;
      }
      out.push(current);
    }
    return out;
  };
  const para = (value: unknown, x = 40, width = 515, size = 10) => { for (const line of wrap(value, width, size)) { room(14); text(line, x, y, size); y -= 14; } };
  const heading = (value: string) => { room(40); y -= 10; text(value.toUpperCase(), 40, y, 10, bold, ORANGE); y -= 16; };

  const invoice = doc.kind === "Invoice";
  page.drawRectangle({ x: 0, y: 742, width: 595, height: 100, color: BLACK });
  page.drawRectangle({ x: 0, y: 738, width: 595, height: 4, color: ORANGE });
  const [, mime, data] = /^data:(image\/(?:png|jpeg|jpg));base64,(.+)$/.exec(LOGO_DATA_URI) ?? [];
  if (data) {
    const bytes = Buffer.from(data, "base64");
    const logo = mime === "image/png" ? await pdf.embedPng(bytes) : await pdf.embedJpg(bytes);
    const scale = Math.min(180 / logo.width, 76 / logo.height);
    page.drawImage(logo, { x: 40, y: 754, width: logo.width * scale, height: logo.height * scale });
  } else text(site.name, 40, 788, 16, bold, WHITE);
  right(invoice ? "INVOICE" : "QUOTATION", 555, 806, 20, bold, WHITE);
  right(String(doc.reference), 555, 786, 11, font, WHITE);
  right("Date: " + doc.issue_date, 555, 770, 10, font, WHITE);
  if (doc.due_date) right("Due: " + doc.due_date, 555, 755, 10, font, WHITE);

  y = 725;
  heading("From"); for (const v of [site.name, site.phoneDisplay, site.serviceArea]) para(v);
  heading("To"); for (const v of [doc.customer_name, customer?.service_address, customer?.primary_phone, customer?.primary_email]) if (v) para(v);
  if (claim) {
    heading("Insurance claim");
    para([claim.insurer, claim.claim_number && "Claim " + claim.claim_number, claim.policy_number && "Policy " + claim.policy_number].filter(Boolean).join(" - "));
    para(["NextGen Solar ref " + claim.reference, claim.damage_type, claim.incident_date && "Incident " + claim.incident_date].filter(Boolean).join(" - "));
    if (Number(claim.excess_cents) > 0) para("Policy excess: " + money(claim.excess_cents));
  }

  const columns = () => { text("Description", 40, y, 9, bold); text("Qty", 310, y, 9, bold); right("Unit price", 470, y, 9, bold); right("Amount", 555, y, 9, bold); y -= 6; page.drawLine({ start: { x: 40, y }, end: { x: 555, y }, thickness: 1, color: BLACK }); y -= 14; };
  y -= 14; room(60); columns();
  for (const line of lines) {
    const description = wrap(line.description, 255), quantity = wrap(`${Number(line.quantity)} ${line.unit}`, 80);
    const count = Math.max(description.length, quantity.length);
    for (let i = 0; i < count; i++) {
      if (y < 60) { page = pdf.addPage([595, 842]); y = 790; columns(); }
      text(description[i] ?? "", 40, y); text(quantity[i] ?? "", 310, y);
      if (i === 0) { right(money(line.unit_price_cents), 470, y); right(money(line.line_total_cents), 555, y); }
      y -= 14;
    }
    y -= 3;
  }

  const total = Number(doc.amount_cents), deposit = Math.round(total * 0.7);
  const totals: [string, string, boolean][] = [["Subtotal", money(doc.subtotal_cents), false]];
  if (Number(doc.discount_cents) > 0) totals.push(["Discount", "-" + money(doc.discount_cents), false]);
  if (Number(doc.vat_enabled) === 1) totals.push(["VAT", money(doc.vat_cents), false]);
  totals.push(["Total", money(total), true]);
  if (invoice) totals.push(["Paid", money(paid?.total), false], ["Balance due", money(Math.max(0, total - Number(paid?.total || 0))), true]);
  else totals.push(["70% deposit", money(deposit), false], ["30% on completion", money(total - deposit), false]);
  room(totals.length * 16 + 10); y -= 8;
  for (const [label, value, strong] of totals) { text(label, 360, y, 10, strong ? bold : font); right(value, 555, y, 10, strong ? bold : font); y -= 16; }

  if (doc.notes) { heading("Notes"); para(doc.notes); }
  const account = process.env.NGMS_BANK_ACCOUNT?.trim();
  heading("Payment (EFT or cash)");
  para("Capitec Entrepreneurs Savings Account - JC Gordon" + (account ? " - Account " + account : ""));
  para("Reference: " + doc.reference);
  room(30); y -= 14; text("One Call. All Solutions.", 40, y, 9, font, GREY);
  return Buffer.from(await pdf.save());
}
