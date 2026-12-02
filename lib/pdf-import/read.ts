import "server-only";
import { extractText, getDocumentProxy } from "unpdf";
import { aiConfigured, readWithAi } from "@/lib/pdf-import/ai";
import { parseText, type Parsed } from "@/lib/pdf-import/parse";

export const GOOD_ENOUGH = 85; // rules result at or above this score is accepted without AI
export type Read = Parsed & { method: "rules" | "ai" | "manual" };

export async function pdfText(bytes: Buffer): Promise<string> {
  try {
    const pdf = await getDocumentProxy(new Uint8Array(bytes));
    const { text } = await extractText(pdf, { mergePages: true });
    return text;
  } catch { return ""; }
}

/** Free rules first; AI only when the PDF is a scan, the rules are unsure, or the owner asks for it. */
export async function readPdf(bytes: Buffer, forceAi = false): Promise<Read & { note?: string }> {
  const text = forceAi ? "" : await pdfText(bytes);
  const rules = text.trim().length >= 40 ? parseText(text) : null;
  if (rules && rules.confidence >= GOOD_ENOUGH) return { ...rules, method: "rules" };
  if (aiConfigured()) {
    try { return { ...await readWithAi(bytes), method: "ai" }; }
    catch (error) {
      const note = (error as Error).message;
      if (rules) return { ...rules, method: "rules", note, warnings: [...rules.warnings, note] };
      return { ...parseText(""), method: "manual", note, warnings: [note, "Fill in the details by hand from the PDF."] };
    }
  }
  if (rules) return { ...rules, method: "rules", warnings: [...rules.warnings, "AI reading is not set up, so please check this one carefully."] };
  return { ...parseText(""), method: "manual", warnings: ["This looks like a scan or photo and AI reading is not set up. Fill in the details by hand from the PDF."] };
}
