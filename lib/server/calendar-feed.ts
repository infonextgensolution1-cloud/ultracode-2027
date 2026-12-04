import "server-only";

export type FeedAppointment = {
  id: string;
  title: string;
  customer_name: string;
  service: string;
  area: string;
  assigned_to: string;
  notes: string | null;
  status: string;
  scheduled_start: string; // UTC, "YYYY-MM-DD HH:MM:SS"
  scheduled_end: string;
};

// RFC 5545 text escaping and line folding at 75 octets, without splitting characters.
const escapeText = (value: string) => value.replace(/\\/g, "\\\\").replace(/;/g, String.raw`\;`).replace(/,/g, "\\,").replace(/\r\n|\r|\n/g, "\\n");
function fold(line: string): string {
  let output = "", size = 0;
  for (const char of line) {
    const bytes = Buffer.byteLength(char);
    if (size + bytes > 75) { output += "\r\n "; size = 1; }
    output += char;
    size += bytes;
  }
  return output;
}
const icsTime = (value: string) => value.replace(/[-:]/g, "").replace(" ", "T") + "Z";

export function buildCalendar(items: FeedAppointment[], host: string): string {
  const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+Z$/, "Z");
  const lines = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//NextGen Solar//Calendar//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
    "X-WR-CALNAME:NextGen Solar Jobs", "REFRESH-INTERVAL;VALUE=DURATION:PT1H", "X-PUBLISHED-TTL:PT1H",
  ];
  for (const item of items) {
    const details = [
      item.customer_name && "Customer: " + item.customer_name,
      item.service && "Service: " + item.service,
      item.assigned_to && "Assigned to: " + item.assigned_to,
      "Status: " + item.status,
      item.notes,
    ].filter(Boolean).join("\n");
    lines.push(
      "BEGIN:VEVENT", `UID:${item.id}@${host}`, "DTSTAMP:" + stamp,
      "DTSTART:" + icsTime(item.scheduled_start), "DTEND:" + icsTime(item.scheduled_end),
      "SUMMARY:" + escapeText(item.title),
      ...(item.area ? ["LOCATION:" + escapeText(item.area)] : []),
      "DESCRIPTION:" + escapeText(details), "END:VEVENT",
    );
  }
  lines.push("END:VCALENDAR");
  return lines.map(fold).join("\r\n") + "\r\n";
}
