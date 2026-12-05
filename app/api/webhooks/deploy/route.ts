import { createHmac, timingSafeEqual } from "node:crypto";
import { after, NextResponse } from "next/server";
import { getDeployStatus, runSelfDeploy } from "@/lib/server/deploy";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

function authorized(request: Request, rawBody: string): boolean {
  const secret = process.env.DEPLOY_WEBHOOK_SECRET?.trim() || "";
  if (secret.length < 24) return false;

  const bearer = request.headers.get("authorization") || "";
  if (bearer.startsWith("Bearer ") && safeEqual(bearer.slice(7).trim(), secret)) {
    return true;
  }

  // Standard GitHub Webhook HMAC-SHA256 signature (x-hub-signature-256: sha256=<hex>)
  const sig = request.headers.get("x-hub-signature-256") || "";
  if (sig.startsWith("sha256=")) {
    const expected = "sha256=" + createHmac("sha256", secret).update(rawBody).digest("hex");
    return safeEqual(sig, expected);
  }
  return false;
}

export async function GET(request: Request) {
  if (!authorized(request, "")) {
    return NextResponse.json({ error: "Unauthorised deploy webhook." }, { status: 401 });
  }
  return NextResponse.json(await getDeployStatus(), { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  const raw = await request.text();
  if (!authorized(request, raw)) {
    return NextResponse.json({ error: "Unauthorised deploy webhook. Configure DEPLOY_WEBHOOK_SECRET (24+ chars)." }, { status: 401 });
  }

  // If sent by GitHub push webhook, ignore pushes to non-main branches.
  try {
    const parsed = raw ? (JSON.parse(raw) as { ref?: string }) : {};
    if (parsed.ref && parsed.ref !== "refs/heads/main") {
      return NextResponse.json({ ok: true, skipped: true, reason: `Ignored push to ${parsed.ref}` });
    }
  } catch {
    // Non-JSON body is fine for Bearer-authenticated triggers.
  }

  // Queue build + Passenger restart asynchronously so GitHub webhooks never time out.
  after(async () => {
    await runSelfDeploy({ switchToUltracode: true, trigger: "github-webhook" });
  });

  return NextResponse.json(
    { ok: true, queued: true, message: "Pulling ultracode-2027 main, building Next.js, and restarting Passenger." },
    { status: 202, headers: { "Cache-Control": "no-store" } },
  );
}
