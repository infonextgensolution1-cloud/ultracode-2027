import { createHmac, timingSafeEqual } from "node:crypto";
import { after, NextResponse } from "next/server";
import { sendEnquiryAlert } from "@/lib/server/notify";
import { normaliseZaPhone, sendWhatsAppText } from "@/lib/server/whatsapp";
import { recordIncomingMessage } from "@/lib/server/whatsapp-intake";
import { logEnquiryActivity } from "@/lib/server/enquiry-crm";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function verifySignature(request: Request, raw: string, appSecret: string): boolean {
  const sig = request.headers.get("x-hub-signature-256") || "";
  if (!sig.startsWith("sha256=")) return false;
  const expected = Buffer.from("sha256=" + createHmac("sha256", appSecret).update(raw).digest("hex"));
  const actual = Buffer.from(sig);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

/** Meta WhatsApp Cloud API webhook verification handshake (GET). */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const mode = url.searchParams.get("hub.mode");
  const token = url.searchParams.get("hub.verify_token");
  const challenge = url.searchParams.get("hub.challenge") || "";
  const expected = process.env.WHATSAPP_VERIFY_TOKEN?.trim() || "";

  if (mode === "subscribe" && expected && token === expected) {
    return new Response(challenge, { status: 200, headers: { "Content-Type": "text/plain" } });
  }
  return NextResponse.json({ error: "Invalid WhatsApp webhook verification token." }, { status: 403 });
}

/** Incoming WhatsApp messages: grouped enquiry intake and guided auto-replies (POST). */
export async function POST(request: Request) {
  const appSecret = process.env.WHATSAPP_APP_SECRET?.trim() || "";
  if (!appSecret) {
    console.error("WhatsApp webhook refused: set WHATSAPP_APP_SECRET.");
    return NextResponse.json({ error: "WhatsApp webhook is not configured." }, { status: 503 });
  }
  const raw = await request.text();
  if (!verifySignature(request, raw, appSecret)) {
    return NextResponse.json({ error: "Invalid WhatsApp signature." }, { status: 401 });
  }

  let payload: Record<string, any>;
  try {
    payload = JSON.parse(raw) as Record<string, any>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  const entries = Array.isArray(payload?.entry) ? payload.entry : [];
  let processed = 0;

  for (const entry of entries) {
    const changes = Array.isArray(entry?.changes) ? entry.changes : [];
    for (const change of changes) {
      const value = change?.value;
      const contacts = Array.isArray(value?.contacts) ? value.contacts : [];
      const messages = Array.isArray(value?.messages) ? value.messages : [];

      for (const msg of messages) {
        const id = String(msg?.id || "");
        const phone = normaliseZaPhone(String(msg?.from || ""));
        const type = String(msg?.type || "");
        // Emoji reactions and system notices are not enquiries.
        if (!id || !phone || type === "reaction" || type === "system") continue;

        const profileName =
          String(contacts.find((c: any) => normaliseZaPhone(String(c?.wa_id || "")) === phone)?.profile?.name || "").trim() ||
          `WhatsApp +${phone}`;
        const text = String(
          msg?.text?.body ||
            msg?.image?.caption ||
            msg?.button?.text ||
            msg?.interactive?.button_reply?.title ||
            msg?.interactive?.list_reply?.title ||
            "",
        ).trim().slice(0, 4000);

        const result = await recordIncomingMessage({
          id,
          phone,
          profileName: profileName.slice(0, 180),
          type,
          text,
          imageMediaId: type === "image" ? String(msg?.image?.id || "") : "",
        });
        processed++;

        after(async () => {
          const [sent] = await Promise.all([
            result.reply ? sendWhatsAppText(phone, result.reply) : null,
            result.alert ? sendEnquiryAlert(result.alert) : null,
          ]);
          // Show the automatic reply on the enquiry's timeline once WhatsApp has accepted it.
          if (sent?.sent && result.reply && result.enquiryId) {
            await logEnquiryActivity(result.enquiryId, "auto_reply", result.reply).catch(() => undefined);
          }
        });
      }
    }
  }

  return NextResponse.json({ ok: true, processed });
}
