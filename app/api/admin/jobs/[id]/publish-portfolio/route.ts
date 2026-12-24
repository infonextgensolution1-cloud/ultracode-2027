import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { AuthError, assertSameOrigin, requestIpHash, requireAdmin } from "@/lib/server/auth";
import { execute, row, rows } from "@/lib/server/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

export async function POST(request: Request, context: Context) {
  try {
    assertSameOrigin(request);
    const user = await requireAdmin();
    // Publishing puts customer job photos on the public website, so it follows the same
    // owner-or-admin rule as every other website publication step.
    if (user.role !== "owner" && user.role !== "admin") throw new AuthError("Only an owner or administrator can publish to the website.", 403);
    const { id: jobId } = await context.params;

    const job = await row("SELECT id,reference,service,area,details FROM jobs WHERE id=? LIMIT 1", [jobId]);
    if (!job) return NextResponse.json({ error: "Job not found." }, { status: 404 });

    const photos = await rows(
      "SELECT jp.media_id,jp.stage FROM job_photos jp WHERE jp.job_id=? ORDER BY jp.created_at",
      [jobId],
    );
    if (!photos.length) {
      return NextResponse.json({ error: "Upload at least one Before or After photo before publishing." }, { status: 400 });
    }

    const service = String(job.service || "Property Maintenance");
    const area = String(job.area || "Helderberg Basin");
    const title = `${service} – ${area}`;
    const marker = `[Job ${job.reference}]`;

    // Publish each attached media asset with SEO alt text
    for (const p of photos) {
      const stageLabel = String(p.stage) === "before" ? "Before" : "After";
      await execute(
        "UPDATE media_assets SET is_published=1, category='Portfolio', alt_text=IF(alt_text='',?,alt_text) WHERE id=?",
        [`${stageLabel}: ${title} by NextGen Solar`, p.media_id],
      );
    }

    // Create or update matching portfolio project
    const existing = await row("SELECT id FROM projects WHERE description LIKE ? LIMIT 1", [`%${marker}%`]);
    const projectId = existing?.id ? String(existing.id) : randomUUID();

    if (existing?.id) {
      await execute(
        "UPDATE projects SET title=?,service=?,location=?,status='Published',completed_at=COALESCE(completed_at,CURDATE()) WHERE id=?",
        [title.slice(0, 180), service.slice(0, 180), area.slice(0, 180), projectId],
      );
      await execute("DELETE FROM project_photos WHERE project_id=?", [projectId]);
    } else {
      const desc = `${String(job.details || `${service} completed in ${area}.`).trim()} ${marker}`.slice(0, 2000);
      await execute(
        "INSERT INTO projects (id,title,service,location,description,completed_at,status,created_by) VALUES (?,?,?,?,?,CURDATE(),'Published',?)",
        [projectId, title.slice(0, 180), service.slice(0, 180), area.slice(0, 180), desc, user.id],
      );
    }

    let sort = 0;
    for (const p of photos) {
      const stage = p.stage === "before" || p.stage === "after" ? p.stage : "general";
      await execute(
        "INSERT INTO project_photos (id,project_id,media_id,stage,sort_order) VALUES (?,?,?,?,?)",
        [randomUUID(), projectId, p.media_id, stage, sort++],
      );
    }

    await execute(
      "INSERT INTO audit_logs (id,actor_id,action,entity_type,entity_id,details_json,ip_hash) VALUES (?,?,'publish_job_portfolio','project',?,?,?)",
      [randomUUID(), user.id, projectId, JSON.stringify({ job_id: jobId, photos: photos.length }), requestIpHash(request)],
    ).catch(() => undefined);

    const gbpPost = [
      `✅ Completed: ${service} in ${area}`,
      ``,
      `Another Helderberg property project wrapped up by our local NextGen Solar crew — swipe through the before-and-after photos to see the difference.`,
      ``,
      `✓ Written fixed quotes before we start`,
      `✓ R0 callout fee in Strand, Gordon’s Bay & Somerset West`,
      `✓ 12 property & solar maintenance trades, one accountable team`,
      ``,
      `📸 WhatsApp a photo for a same-day quote: 063 138 7945`,
      `🌐 https://www.nextgensolarmaintenance.co.za/portfolio`,
    ].join("\n");

    return NextResponse.json({
      ok: true,
      project_id: projectId,
      published_photos: photos.length,
      gbp_post: gbpPost,
    });
  } catch (error) {
    const status = error instanceof AuthError ? error.status : 500;
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not publish job photos." }, { status });
  }
}
