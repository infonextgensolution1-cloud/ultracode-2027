import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { AuthError, assertSameOrigin, requestIpHash, requireAdmin } from "@/lib/server/auth";
import { execute } from "@/lib/server/db";
import { getDeployStatus, runSelfDeploy } from "@/lib/server/deploy";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await requireAdmin();
    if (user.role !== "owner" && user.role !== "admin") {
      return NextResponse.json({ error: "Only an owner or administrator can inspect server deployment." }, { status: 403 });
    }
    return NextResponse.json(await getDeployStatus(), { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const status = error instanceof AuthError ? error.status : 500;
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed to read deploy status." }, { status });
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const user = await requireAdmin();
    if (user.role !== "owner" && user.role !== "admin") {
      return NextResponse.json({ error: "Only an owner or administrator can deploy updates." }, { status: 403 });
    }
    const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
    const switchToUltracode = body.switchToUltracode !== false;
    const summary = await runSelfDeploy({ switchToUltracode, trigger: `admin:${user.email}` });
    await execute(
      "INSERT INTO audit_logs (id,actor_id,action,entity_type,entity_id,details_json,ip_hash) VALUES (?,?,'deploy_server','system','ultracode-2027',?,?)",
      [randomUUID(), user.id, JSON.stringify({ ok: summary.ok, commit: (summary as { commit?: string }).commit || "" }), requestIpHash(request)],
    ).catch(() => undefined);
    return NextResponse.json(summary, { status: summary.ok ? 200 : 500, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const status = error instanceof AuthError ? error.status : 500;
    return NextResponse.json({ error: error instanceof Error ? error.message : "Deployment failed." }, { status });
  }
}
