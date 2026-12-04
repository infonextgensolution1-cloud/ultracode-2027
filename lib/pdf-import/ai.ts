import "server-only";
import { sanitize, scoreData, type Parsed } from "@/lib/pdf-import/parse";

const PROMPT = `This PDF is an old quotation or invoice issued by NextGen Solar (formerly NextGen Maintenance Solutions / NGMS), a South African maintenance business. Read it and reply with ONLY a JSON object, no other text:
{"kind":"Quotation" or "Invoice","reference":"document number as printed","issue_date":"YYYY-MM-DD","due_date":"YYYY-MM-DD or empty","customer_name":"the CLIENT (never NextGen/NextGen Solar)","phone":"client phone","email":"client email","address":"client/site address","status":"Paid if the invoice is marked paid, Accepted if a quotation is marked accepted, otherwise empty","lines":[{"description":"","quantity":1,"unit":"item","unit_price":0,"total":0}],"discount":0,"vat":0,"total":0,"notes":""}
Amounts are plain numbers in South African rand (no R, no thousand separators). Dates are day-first in South Africa. "total" is the final amount payable/quoted. If a value is not on the document use "" or 0. Do not invent anything.`;

export function aiConfigured(): boolean { return !!process.env.ANTHROPIC_API_KEY?.trim(); }

/** Reads a PDF (text or scanned) with Claude. Throws a readable error when it cannot. */
export async function readWithAi(bytes: Buffer): Promise<Parsed> {
  const key = process.env.ANTHROPIC_API_KEY?.trim();
  if (!key) throw new Error("AI reading is not set up (ANTHROPIC_API_KEY missing on the server).");
  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify({
      model: process.env.ANTHROPIC_MODEL?.trim() || "claude-haiku-5-5",
      max_tokens: 3000,
      messages: [{ role: "user", content: [
        { type: "document", source: { type: "base64", media_type: "application/pdf", data: bytes.toString("base64") } },
        { type: "text", text: PROMPT },
      ] }],
    }),
    signal: AbortSignal.timeout(90_000),
  });
  const body = await response.json().catch(() => null) as { content?: { type: string; text?: string }[]; error?: { message?: string } } | null;
  if (!response.ok) throw new Error("AI reading failed: " + (body?.error?.message || "HTTP " + response.status));
  const reply = (body?.content ?? []).map(part => part.text ?? "").join("");
  const start = reply.indexOf("{"), end = reply.lastIndexOf("}");
  if (start < 0 || end <= start) throw new Error("AI reading returned no data.");
  let json: Record<string, unknown>;
  try { json = JSON.parse(reply.slice(start, end + 1)); } catch { throw new Error("AI reading returned unreadable data."); }
  const data = sanitize(json);
  return { data, ...scoreData(data) };
}
