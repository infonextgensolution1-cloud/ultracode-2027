import "server-only";
import { createHash, randomUUID } from "node:crypto";
import { executeOn, getDb, row } from "@/lib/server/db";
import { saveMedia } from "@/lib/server/media";
import type { StaffUser } from "@/lib/server/auth";
import { fetchWhatsAppMedia } from "@/lib/server/whatsapp";
import { detectSuburb, inferServiceFromMessage, planIntakeReply, refineService } from "@/lib/whatsapp-bot";
import type { EnquiryAlert } from "@/lib/server/notify";
import { logEnquiryActivity } from "@/lib/server/enquiry-crm";

/** Messages join an open enquiry if the last one arrived within this many days. */
const GROUP_DAYS = 7;
const DETAILS_MAX = 12000;

export type IncomingMessage = {
  id: string;
  phone: string;
  profileName: string;
  type: string;
  text: string;
  imageMediaId: string;
};

export type IntakeResult = { reply: string | null; alert: EnquiryAlert | null; enquiryId?: string };

const keyFor = (id: string) => createHash("sha256").update(id).digest("hex");

async function alreadyHandled(key: string): Promise<boolean> {
  return Boolean(await row("SELECT 1 AS found FROM whatsapp_messages WHERE message_key=? LIMIT 1", [key]));
}

/** Saves an incoming photo to the Media Library. Returns null if it could not be saved. */
async function storePhoto(mediaId: string, phone: string): Promise<string | null> {
  try {
    const staff = await row("SELECT id,name,email,role FROM staff_users WHERE is_active=1 ORDER BY FIELD(role,'owner','admin','manager','staff') LIMIT 1");
    const downloaded = staff ? await fetchWhatsAppMedia(mediaId) : null;
    if (!staff || !downloaded) return null;
    const ext = downloaded.mimeType.includes("png") ? "png" : "jpg";
    const file = new File([new Uint8Array(downloaded.bytes)], `whatsapp-${phone}-${Date.now()}.${ext}`, { type: downloaded.mimeType });
    const media = await saveMedia(file, staff as unknown as StaffUser, "WhatsApp enquiry");
    return String(media.id);
  } catch (error) {
    console.error("WhatsApp photo could not be saved:", error instanceof Error ? error.message : "unknown error");
    return null;
  }
}

/**
 * Records one incoming message against the sender's open enquiry, creating the enquiry if needed.
 * Throws on database failure so that Meta delivers the message again.
 */
export async function recordIncomingMessage(message: IncomingMessage): Promise<IntakeResult> {
  const nothing: IntakeResult = { reply: null, alert: null };
  const key = keyFor(message.id);
  if (await alreadyHandled(key)) return nothing;

  const isPhoto = Boolean(message.imageMediaId);
  const mediaId = isPhoto ? await storePhoto(message.imageMediaId, message.phone) : null;

  let note = message.text;
  if (isPhoto) {
    note = [
      message.text,
      mediaId ? `[Photo saved in Media Library: ${mediaId}]` : "[A photo arrived but could not be saved. Open it in WhatsApp.]",
    ].filter(Boolean).join("\n");
  } else if (!note) {
    note = `[Customer sent a ${message.type || "message"} that is not shown here. Open it in WhatsApp.]`;
  }

  const phone = "+" + message.phone;
  const lock = "ngms-wa-" + message.phone;
  const connection = await getDb().getConnection();
  let locked = false;
  try {
    // One message at a time per sender, so photos sent together share an enquiry.
    const [lockRows] = await executeOn(connection, "SELECT GET_LOCK(?,10) AS got", [lock]);
    locked = Number(lockRows[0]?.got) === 1;
    if (!locked) throw new Error("WhatsApp intake is busy for this sender.");
    await connection.beginTransaction();

    const [seen] = await executeOn(connection, "SELECT 1 FROM whatsapp_messages WHERE message_key=?", [key]);
    if (seen.length) {
      await connection.commit();
      return nothing;
    }

    const [open] = await executeOn(connection,
      `SELECT e.id,e.reference,e.status,e.service,e.area,e.details FROM enquiries e
       WHERE e.source='whatsapp' AND e.phone=? AND e.status IN ('New','Contacted','Site visit','Quoted','On hold')
         AND COALESCE((SELECT MAX(m.received_at) FROM whatsapp_messages m WHERE m.enquiry_id=e.id), e.created_at) > DATE_SUB(NOW(), INTERVAL ${GROUP_DAYS} DAY)
       ORDER BY e.created_at DESC LIMIT 1 FOR UPDATE`, [phone]);
    const current = open[0] as Record<string, string> | undefined;
    const isNew = !current;

    const enquiryId = current ? String(current.id) : randomUUID();
    const reference = current
      ? String(current.reference)
      : "NGS-" + new Date().toISOString().slice(0, 10).replace(/-/g, "") + "-" + enquiryId.slice(0, 6).toUpperCase();
    const area = current?.area || detectSuburb(message.text);
    const service = current
      ? refineService(String(current.service), message.text, isPhoto)
      : inferServiceFromMessage(message.text, isPhoto);
    const details = (current ? `${current.details}\n\n${note}` : note).slice(0, DETAILS_MAX);

    if (current) {
      await executeOn(connection, "UPDATE enquiries SET service=?,area=?,details=? WHERE id=?", [service, area, details, enquiryId]);
    } else {
      const [matches] = await executeOn(connection,
        "SELECT id FROM customers WHERE REPLACE(REPLACE(primary_phone,' ',''),'+','') LIKE ? LIMIT 1",
        [`%${message.phone.slice(-9)}`]);
      let customerId = matches[0]?.id ? String(matches[0].id) : "";
      if (!customerId) {
        customerId = randomUUID();
        await executeOn(connection,
          "INSERT INTO customers (id,display_name,customer_type,primary_phone,notes) VALUES (?,?,'Individual',?,?)",
          [customerId, message.profileName, phone, "Auto-created from WhatsApp Cloud webhook"]);
      }
      await executeOn(connection,
        "INSERT INTO enquiries (id,reference,customer_id,customer_name,phone,email,service,area,details,status,submission_key,source) VALUES (?,?,?,?,?,'',?,?,?,'New',?,'whatsapp')",
        [enquiryId, reference, customerId, message.profileName, phone, service, area, details, "wa-" + key.slice(0, 64)]);
    }

    const [history] = await executeOn(connection, "SELECT has_photo,reply_kind FROM whatsapp_messages WHERE enquiry_id=?", [enquiryId]);
    const earlier = history as Array<{ has_photo: number; reply_kind: string | null }>;
    const plan = planIntakeReply({
      isNew,
      status: current ? String(current.status) : "New",
      text: message.text,
      hasPhoto: isPhoto || earlier.some(item => Number(item.has_photo) === 1),
      area,
      service,
      sent: earlier.map(item => item.reply_kind || "").filter(Boolean),
      reference,
    });

    await executeOn(connection,
      "INSERT INTO whatsapp_messages (message_key,enquiry_id,media_id,has_photo,reply_kind) VALUES (?,?,?,?,?)",
      [key, enquiryId, mediaId, isPhoto ? 1 : 0, plan?.kind ?? null]);
    await logEnquiryActivity(enquiryId, "whatsapp_in", note, null, mediaId, connection);
    await executeOn(connection, "UPDATE enquiries SET last_customer_message_at=UTC_TIMESTAMP() WHERE id=?", [enquiryId]);
    await connection.commit();

    // Email the owner for a new enquiry and again once the details are complete.
    const alert = isNew || plan?.kind === "complete"
      ? { reference, customer: message.profileName, phone, email: "", service, area: area || "WhatsApp", details, source: "whatsapp" }
      : null;
    return { reply: plan?.text ?? null, alert, enquiryId };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    if (locked) await executeOn(connection, "SELECT RELEASE_LOCK(?)", [lock]).catch(() => undefined);
    connection.release();
  }
}
