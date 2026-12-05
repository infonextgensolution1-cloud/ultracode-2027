import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { after, NextResponse } from "next/server";
import { execute, row } from "@/lib/server/db";
import { saveMedia } from "@/lib/server/media";
import { sendEnquiryAlert } from "@/lib/server/notify";
import type { StaffUser } from "@/lib/server/auth";
import {
  buildWhatsAppAutoReply,
  fetchWhatsAppMedia,
  inferServiceFromMessage,
  normaliseZaPhone,
  sendWhatsAppText,
} from "@/lib/server/whatsapp";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function verifySignature(request: Request, raw: string): boolean {
  const appSecret = process.env.WHATSAPP_APP_SECRET?.trim() || "";
  if (!appSecret) return true; // Optional during initial sandbox verification; enforced once set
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

/** Incoming WhatsApp message + photo auto-CRM intake & instant auto-reply (POST). */
export async function POST(request: Request) {
  const raw = await request.text();
  if (!verifySignature(request, raw)) {
    return NextResponse.json({ error: "Invalid WhatsApp signature." }, { status: 401 });
  }

  let payload: Record<string, any>;
  try {
    payload = JSON.parse(raw) as Record<string, any>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  const entries = Array.isArray(payload.entry) ? payload.entry : [];
  let processed = 0;

  for (const entry of entries) {
    const changes = Array.isArray(entry?.changes) ? entry.changes : [];
    for (const change of changes) {
      const value = change?.value;
      const contacts = Array.isArray(value?.contacts) ? value.contacts : [];
      const messages = Array.isArray(value?.messages) ? value.messages : [];

      for (const msg of messages) {
        const msgId = String(msg?.id || "").slice(0, 68);
        const fromRaw = String(msg?.from || "");
        const phone = normaliseZaPhone(fromRaw);
        if (!msgId || !phone) continue;

        const submissionKey = ("wa-" + msgId).slice(0, 80);
        const dup = await row("SELECT reference FROM enquiries WHERE submission_key=? LIMIT 1", [submissionKey]).catch(() => null);
        if (dup) continue;

        const profileName =
          String(contacts.find((c: any) => normaliseZaPhone(String(c?.wa_id || "")) === phone)?.profile?.name || "").trim() ||
          `WhatsApp +${phone}`;

        const textBody =
          String(
            msg?.text?.body ||
              msg?.image?.caption ||
              msg?.interactive?.button_reply?.title ||
              msg?.interactive?.list_reply?.title ||
              "",
          ).trim();
        const imageMediaId = msg?.type === "image" ? String(msg?.image?.id || "") : "";
        const hasPhoto = Boolean(imageMediaId);
        const service = inferServiceFromMessage(textBody, hasPhoto);

        // Link or create customer record by phone
        let customerId: string | null = null;
        const existingCustomer = await row(
          "SELECT id FROM customers WHERE REPLACE(REPLACE(primary_phone,' ',''),'+','') LIKE ? LIMIT 1",
          [`%${phone.slice(-9)}`],
        ).catch(() => null);
        if (existingCustomer?.id) {
          customerId = String(existingCustomer.id);
        } else {
          const cid = randomUUID();
          await execute(
            "INSERT INTO customers (id,display_name,customer_type,primary_phone,notes) VALUES (?,?,'Individual',?,?)",
            [cid, profileName.slice(0, 180), "+" + phone, "Auto-created from WhatsApp Cloud webhook"],
          ).catch(() => undefined);
          customerId = cid;
        }

        // Optional: download incoming WhatsApp photo into media_assets under the first active owner/admin
        let savedMediaNote = "";
        if (hasPhoto) {
          const staff = await row("SELECT id,name,email,role FROM staff_users WHERE is_active=1 ORDER BY FIELD(role,'owner','admin','manager','staff') LIMIT 1").catch(() => null);
          const downloaded = await fetchWhatsAppMedia(imageMediaId);
          if (staff && downloaded) {
            const ext = downloaded.mimeType.includes("png") ? "png" : "jpg";
            const file = new File([new Uint8Array(downloaded.bytes)], `whatsapp-${Date.now()}.${ext}`, { type: downloaded.mimeType });
            const media = await saveMedia(file, staff as unknown as StaffUser, "WhatsApp enquiry").catch(() => null);
            if (media?.id) savedMediaNote = `\n[Saved WhatsApp photo in Media Library: ${media.id}]`;
          }
        }

        const enquiryId = randomUUID();
        const reference = "NGS-" + new Date().toISOString().slice(0, 10).replace(/-/g, "") + "-" + enquiryId.slice(0, 6).toUpperCase();
        const details = ((textBody || (hasPhoto ? "Customer sent a job photo via WhatsApp." : "WhatsApp enquiry")) + savedMediaNote).slice(0, 4000);

        await execute(
          "INSERT INTO enquiries (id,reference,customer_id,customer_name,phone,email,service,area,details,status,submission_key,source) VALUES (?,?,?,?,?,'',?,'',?,'New',?,'whatsapp')",
          [enquiryId, reference, customerId, profileName.slice(0, 180), "+" + phone, service, details, submissionKey],
        );
        processed++;

        const reply = buildWhatsAppAutoReply(textBody, hasPhoto, reference);
        after(async () => {
          await Promise.all([
            sendWhatsAppText(phone, reply),
            sendEnquiryAlert({
              reference,
              customer: profileName,
              phone: "+" + phone,
              email: "",
              service,
              area: "WhatsApp",
              details,
              source: "whatsapp",
            }),
          ]);
        });
      }
    }
  }

  return NextResponse.json({ ok: true, processed });
}
