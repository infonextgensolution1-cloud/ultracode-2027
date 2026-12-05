import "server-only";
import { rows } from "@/lib/server/db";

// Reads the first-party site counters (site_events) for the admin Website traffic screen.
// Covers the last 30 days. Holds counts only, never visitor identities.
const WINDOW = "DATE_SUB(UTC_DATE(),INTERVAL 30 DAY)";
const COUNTS = "SUM(event_name='page_view') AS page_views,SUM(event_name='whatsapp_click') AS whatsapp_clicks,SUM(event_name='call_click') AS call_clicks";
const n = (v: unknown) => Number(v ?? 0);

export async function websiteTraffic() {
  const [daily, sources, pages, devices] = await Promise.all([
    rows(`SELECT DATE_FORMAT(event_day,'%Y-%m-%d') AS day,${COUNTS} FROM site_events WHERE event_day>=${WINDOW} GROUP BY event_day ORDER BY event_day`),
    rows(`SELECT source,${COUNTS} FROM site_events WHERE event_day>=${WINDOW} GROUP BY source ORDER BY page_views DESC LIMIT 20`),
    rows(`SELECT page_path,${COUNTS} FROM site_events WHERE event_day>=${WINDOW} GROUP BY page_path ORDER BY page_views DESC LIMIT 20`),
    rows(`SELECT device,${COUNTS} FROM site_events WHERE event_day>=${WINDOW} GROUP BY device ORDER BY page_views DESC`),
  ]);
  const clean = (list: Record<string, unknown>[]) => list.map(r => ({
    ...r,
    page_views: n(r.page_views),
    whatsapp_clicks: n(r.whatsapp_clicks),
    call_clicks: n(r.call_clicks),
  }));
  const dailyRows = clean(daily);
  const totals = dailyRows.reduce(
    (sum, r) => ({
      page_views: sum.page_views + Number(r.page_views),
      whatsapp_clicks: sum.whatsapp_clicks + Number(r.whatsapp_clicks),
      call_clicks: sum.call_clicks + Number(r.call_clicks),
    }),
    { page_views: 0, whatsapp_clicks: 0, call_clicks: 0 },
  );
  return { days: 30, totals, daily: dailyRows, sources: clean(sources), pages: clean(pages), devices: clean(devices) };
}
