import { NextResponse } from "next/server";
import { execute } from "@/lib/server/db";
import { requestIpHash } from "@/lib/server/auth";
import { rateLimit } from "@/lib/rate-limit";
import { parseSiteEvent } from "@/lib/analytics";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NO_CONTENT = { status: 204, headers: { "Cache-Control": "no-store" } };

// Accepts first-party page view and contact-click counts. Never stores IP addresses or cookies.
// The hashed IP is used only in memory for rate limiting.
export async function POST(request: Request) {
  try {
    const event = parseSiteEvent(await request.json().catch(() => null));
    if (!event) return NextResponse.json({ ok: false }, { status: 400 });
    if (!rateLimit(`site-event:${requestIpHash(request)}`, 120, 60 * 1000)) {
      return new NextResponse(null, { status: 429, headers: { "Cache-Control": "no-store" } });
    }
    const today = new Date().toISOString().slice(0, 10);
    await execute(
      "INSERT INTO site_events (event_name,page_path,source,device,event_day) VALUES (?,?,?,?,?)",
      [event.event, event.path, event.source, event.device, today],
    );
    return new NextResponse(null, NO_CONTENT);
  } catch {
    // Analytics must never break the visitor's page.
    return new NextResponse(null, NO_CONTENT);
  }
}
