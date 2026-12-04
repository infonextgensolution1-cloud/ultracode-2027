import { createHash } from "node:crypto";
import { row, rows } from "@/lib/server/db";
import { buildCalendar, type FeedAppointment } from "@/lib/server/calendar-feed";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Read-only appointment feed for phone calendars. The secret link is the only credential,
// so it stops working when it is replaced, turned off, or its owner loses admin access.
export async function GET(request: Request, context: { params: Promise<{ token: string }> }) {
  const notFound = () => new Response("Not found", { status: 404, headers: { "Cache-Control": "no-store" } });
  const token = (await context.params).token.replace(/\.ics$/, "");
  if (!/^[a-f0-9]{64}$/.test(token)) return notFound();
  try {
    const link = await row(
      "SELECT c.user_id FROM calendar_feeds c JOIN staff_users u ON u.id=c.user_id WHERE c.token_hash=? AND u.is_active=1 AND u.role IN ('owner','admin','manager')",
      [createHash("sha256").update(token).digest("hex")],
    );
    if (!link) return notFound();
    const items = await rows(
      "SELECT id,title,customer_name,service,area,assigned_to,notes,status,scheduled_start,scheduled_end FROM schedules WHERE status<>'Cancelled' AND scheduled_start>=DATE_SUB(UTC_TIMESTAMP(),INTERVAL 90 DAY) ORDER BY scheduled_start LIMIT 1000",
    );
    return new Response(buildCalendar(items as unknown as FeedAppointment[], new URL(process.env.APP_BASE_URL || request.url).hostname), {
      headers: {
        "Content-Type": "text/calendar; charset=utf-8",
        "Content-Disposition": 'inline; filename="ngms-jobs.ics"',
        "Cache-Control": "private, no-store",
        "X-Robots-Tag": "noindex",
      },
    });
  } catch (error) {
    console.error("NextGen Solar calendar feed error:", error);
    return new Response("Calendar unavailable", { status: 503 });
  }
}
