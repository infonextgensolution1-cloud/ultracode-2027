import "server-only";
import {
  buildWhatsAppAutoReply,
  inferServiceFromMessage,
  normaliseZaPhone,
} from "@/lib/whatsapp-bot";

export { buildWhatsAppAutoReply, inferServiceFromMessage, normaliseZaPhone };

export function whatsappCloudConfigured(): boolean {
  return Boolean(process.env.WHATSAPP_ACCESS_TOKEN?.trim() && process.env.WHATSAPP_PHONE_NUMBER_ID?.trim());
}

/** Sends a WhatsApp message via the official Meta Cloud API when configured. Never throws. */
export async function sendWhatsAppText(toRaw: string, body: string): Promise<{ sent: boolean; to: string }> {
  const to = normaliseZaPhone(toRaw);
  const token = process.env.WHATSAPP_ACCESS_TOKEN?.trim() || "";
  const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim() || "";
  if (!to || !token || !phoneId) return { sent: false, to };

  try {
    const res = await fetch(`https://graph.facebook.com/v21.0/${encodeURIComponent(phoneId)}/messages`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        recipient_type: "individual",
        to,
        type: "text",
        text: { preview_url: true, body: body.slice(0, 3800) },
      }),
    });
    return { sent: res.ok, to };
  } catch (error) {
    console.error("WhatsApp Cloud send failed:", error instanceof Error ? error.message : "unknown error");
    return { sent: false, to };
  }
}

/** Downloads an incoming WhatsApp image attachment via Meta Graph API. */
export async function fetchWhatsAppMedia(mediaId: string): Promise<{ bytes: Buffer; mimeType: string } | null> {
  const token = process.env.WHATSAPP_ACCESS_TOKEN?.trim() || "";
  if (!token || !mediaId) return null;
  try {
    const metaRes = await fetch(`https://graph.facebook.com/v21.0/${encodeURIComponent(mediaId)}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!metaRes.ok) return null;
    const meta = (await metaRes.json()) as { url?: string; mime_type?: string };
    if (!meta.url) return null;
    const fileRes = await fetch(meta.url, { headers: { Authorization: `Bearer ${token}` } });
    if (!fileRes.ok) return null;
    const bytes = Buffer.from(await fileRes.arrayBuffer());
    return { bytes, mimeType: meta.mime_type || "image/jpeg" };
  } catch {
    return null;
  }
}
