import "server-only";
import { randomUUID } from "node:crypto";
import { CLAIM_PHOTO_STAGES, CLAIM_STATUSES, DAMAGE_TYPES } from "@/lib/catalog";
import type { StaffUser } from "@/lib/server/auth";
import { execute, executeOn, row, rows, transaction } from "@/lib/server/db";
import { removeMedia, saveMedia } from "@/lib/server/media";
import { cents, optionalDate, text, type Body, type Result } from "@/lib/server/validate";

const FIELDS = ["property_address", "insurer", "policy_number", "claim_number", "assessor_name", "assessor_phone", "assessor_email",
  "incident_date", "assessment_date", "damage_type", "damage_description", "cause_findings", "excess_cents", "approved_cents", "status", "notes"];

function values(input: Body): unknown[] {
  const insurer = text(input.insurer, 180);
  const damage = text(input.damage_type, 80) || "Other";
  const status = text(input.status, 30) || "New";
  if (insurer.length < 2) throw new Error("Enter the insurer name.");
  if (!DAMAGE_TYPES.includes(damage)) throw new Error("Choose a damage type.");
  if (!CLAIM_STATUSES.includes(status)) throw new Error("Choose a claim status.");
  return [text(input.property_address, 500), insurer, text(input.policy_number, 100), text(input.claim_number, 100),
    text(input.assessor_name, 180), text(input.assessor_phone, 40), text(input.assessor_email, 254),
    optionalDate(input.incident_date), optionalDate(input.assessment_date), damage,
    text(input.damage_description, 4000), text(input.cause_findings, 4000),
    cents(input.excess), cents(input.approved_amount), status, text(input.notes, 4000)];
}

export async function claimDetail(id: string) {
  const item = await row("SELECT * FROM insurance_claims WHERE id=? LIMIT 1", [id]);
  if (!item) return null;
  const [photos, quote, lines, quotes] = await Promise.all([
    rows("SELECT p.id,p.media_id,p.stage,p.caption,m.original_name,m.content_type FROM claim_photos p JOIN media_assets m ON m.id=p.media_id WHERE p.claim_id=? ORDER BY p.created_at", [id]),
    row("SELECT * FROM documents WHERE id=? LIMIT 1", [item.quote_document_id]),
    rows("SELECT * FROM document_lines WHERE document_id=? ORDER BY sort_order,description", [item.quote_document_id]),
    rows("SELECT id,reference,amount_cents,status FROM documents WHERE kind='Quotation' AND customer_id=? ORDER BY created_at DESC LIMIT 100", [item.customer_id]),
  ]);
  return {
    item, quote, lines, quotes,
    photos: photos.map(photo => ({ ...photo, url: "/api/admin/media/" + encodeURIComponent(String(photo.media_id)) + "/file" })),
  };
}

async function createClaim(input: Body, user: StaffUser): Promise<Result> {
  const fields = values(input);
  const id = randomUUID();
  const reference = "CLM-" + new Date().toISOString().slice(0, 10).replace(/-/g, "") + "-" + id.slice(0, 6).toUpperCase();
  await transaction(async connection => {
    let customerId = text(input.customer_id, 36);
    let name: string;
    if (customerId) {
      const [found] = await executeOn(connection, "SELECT display_name FROM customers WHERE id=?", [customerId]);
      if (!found[0]) throw new Error("Customer record was not found.");
      name = String(found[0].display_name);
    } else {
      name = text(input.new_customer_name, 180);
      if (name.length < 2) throw new Error("Choose a customer or enter a new customer name.");
      customerId = randomUUID();
      await executeOn(connection, "INSERT INTO customers (id,display_name,primary_phone,service_address) VALUES (?,?,?,?)",
        [customerId, name, text(input.new_customer_phone, 40), text(input.property_address, 500)]);
    }
    await executeOn(connection,
      `INSERT INTO insurance_claims (id,reference,customer_id,customer_name,created_by,${FIELDS.join(",")}) VALUES (?,?,?,?,?,${FIELDS.map(() => "?").join(",")})`,
      [id, reference, customerId, name, user.id, ...fields]);
  });
  return { data: { item: await row("SELECT * FROM insurance_claims WHERE id=?", [id]) }, status: 201, audit: { action: "create", type: "insurance_claim", id } };
}

// Handles /api/admin/claims[/:id[/photos[/:photoId]]].
export async function handleClaims(request: Request, method: string, id: string | undefined, action: string | undefined, extraId: string | undefined, input: Body, user: StaffUser): Promise<Result | null> {
  if (!id) {
    if (method === "GET") return { data: { items: await rows("SELECT c.*,d.reference AS quote_reference,d.amount_cents AS quote_cents FROM insurance_claims c LEFT JOIN documents d ON d.id=c.quote_document_id ORDER BY c.created_at DESC LIMIT 500") } };
    return method === "POST" ? createClaim(input, user) : null;
  }
  const claim = await row("SELECT id,customer_id FROM insurance_claims WHERE id=?", [id]);
  if (!claim) return { data: { error: "Claim not found." }, status: 404 };
  const logged = (name: string) => ({ action: name, type: "insurance_claim", id });

  if (!action) {
    if (method === "GET") return { data: await claimDetail(id) };
    if (method === "PATCH") {
      const fields = values(input);
      const quoteId = text(input.quote_document_id, 36) || null;
      if (quoteId && !await row("SELECT id FROM documents WHERE id=? AND kind='Quotation' AND customer_id=?", [quoteId, claim.customer_id])) {
        throw new Error("Choose a quotation for this customer.");
      }
      await execute(`UPDATE insurance_claims SET ${FIELDS.map(f => f + "=?").join(",")},quote_document_id=? WHERE id=?`, [...fields, quoteId, id]);
      return { data: await claimDetail(id), audit: logged("update") };
    }
    return null;
  }

  if (action !== "photos") return null;
  if (!extraId && method === "POST") {
    const form = await request.formData();
    const file = form.get("file");
    const stage = text(form.get("stage"), 12);
    if (!CLAIM_PHOTO_STAGES.some(item => item.key === stage)) return { data: { error: "Choose a photo group." }, status: 400 };
    if (!(file instanceof File)) return { data: { error: "Attach a file." }, status: 400 };
    if (stage !== "document" && !file.type.startsWith("image/")) return { data: { error: "Add PDF files under Documents." }, status: 400 };
    const media = await saveMedia(file, user, "Insurance Claims");
    const photoId = randomUUID();
    try {
      await execute("INSERT INTO claim_photos (id,claim_id,media_id,stage,caption) VALUES (?,?,?,?,?)",
        [photoId, id, media.id, stage, text(form.get("caption"), 300)]);
    } catch (error) {
      await removeMedia(String(media.id));
      throw error;
    }
    return { data: { item: { id: photoId } }, status: 201, audit: logged("attach_photo") };
  }
  if (extraId && (method === "DELETE" || method === "PATCH")) {
    const photo = await row("SELECT media_id FROM claim_photos WHERE id=? AND claim_id=?", [extraId, id]);
    if (!photo) return { data: { error: "Photo not found." }, status: 404 };
    if (method === "PATCH") {
      await execute("UPDATE claim_photos SET caption=? WHERE id=?", [text(input.caption, 300), extraId]);
      return { data: { saved: true } };
    }
    await execute("DELETE FROM claim_photos WHERE id=?", [extraId]);
    // The file is kept if a portfolio project, slide or job also uses it.
    const used = await row("SELECT 1 AS used FROM project_photos WHERE media_id=? UNION SELECT 1 FROM homepage_slides WHERE media_id=? UNION SELECT 1 FROM job_photos WHERE media_id=? LIMIT 1",
      [photo.media_id, photo.media_id, photo.media_id]);
    if (!used) await removeMedia(String(photo.media_id));
    return { data: { deleted: true, file_kept: Boolean(used) }, audit: logged("remove_photo") };
  }
  return null;
}
