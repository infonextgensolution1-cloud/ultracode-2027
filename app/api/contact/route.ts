import { NextResponse } from "next/server";
import { POST as saveEnquiry } from "@/app/api/public/enquiries/route";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");

/** Website contact form. Saves the enquiry in the admin and emails the alert if SMTP is set up. */
export async function POST(request: Request) {
  const raw = await request.text();
  if (raw.length > 12_000) return NextResponse.json({ ok: false, error: "Enquiry is too large." }, { status: 413 });
  let body: Record<string, unknown>;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("not an object");
    body = parsed as Record<string, unknown>;
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid enquiry data." }, { status: 400 });
  }
  const phone = text(body.phone);
  const digits = phone.replace(/\D/g, "");
  const description = text(body.description);
  if (!text(body.website) && (digits.length < 9 || digits.length > 13)) {
    return NextResponse.json({ ok: false, error: "Please check your contact number." }, { status: 400 });
  }
  // Short job descriptions are accepted from this form; the saved text keeps the visitor's words.
  const details = description && description.length < 10 ? "Job description: " + description : description;
  return saveEnquiry(new Request(request.url, {
    method: "POST",
    headers: request.headers,
    body: JSON.stringify({
      customer_name: body.name, phone, email: body.email, service: body.service,
      area: body.location, details, website: body.website, source: body.source,
    }),
  }));
}
