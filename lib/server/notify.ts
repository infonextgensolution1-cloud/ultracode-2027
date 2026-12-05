import "server-only";
import nodemailer from "nodemailer";

export type EnquiryAlert = {
  reference: string;
  customer: string;
  phone: string;
  email: string;
  service: string;
  area: string;
  details: string;
  source?: string;
};

const oneLine = (value: string) => value.replace(/[\r\n]+/g, " ").trim();

function makeTransport() {
  const { SMTP_HOST, SMTP_USER, SMTP_PASSWORD, SMTP_FROM } = process.env;
  const port = Number(process.env.SMTP_PORT || 587);
  if (!SMTP_HOST || !SMTP_FROM) return null;
  return {
    from: SMTP_FROM,
    transport: nodemailer.createTransport({
      host: SMTP_HOST,
      port,
      secure: port === 465,
      requireTLS: port !== 465 && Boolean(SMTP_USER),
      auth: SMTP_USER ? { user: SMTP_USER, pass: SMTP_PASSWORD || "" } : undefined,
      connectionTimeout: 8000,
      greetingTimeout: 8000,
      socketTimeout: 15000,
    }),
  };
}

/** Emails the owner about a new website or WhatsApp enquiry. Never throws. */
export async function sendEnquiryAlert(enquiry: EnquiryAlert): Promise<void> {
  const { NOTIFY_EMAIL, APP_BASE_URL } = process.env;
  const mailer = makeTransport();
  if (!mailer || !NOTIFY_EMAIL) {
    console.warn("Enquiry alert not sent: set SMTP_HOST, SMTP_FROM and NOTIFY_EMAIL.");
    return;
  }
  try {
    await mailer.transport.sendMail({
      from: mailer.from,
      to: NOTIFY_EMAIL,
      replyTo: enquiry.email || undefined,
      subject: oneLine(`New enquiry ${enquiry.reference}: ${enquiry.service} (${enquiry.area})`),
      text: [
        `Reference: ${enquiry.reference}`,
        `Source: ${oneLine(enquiry.source || "website")}`,
        `Name: ${oneLine(enquiry.customer)}`,
        `Phone: ${oneLine(enquiry.phone) || "-"}`,
        `Email: ${enquiry.email || "-"}`,
        `Service: ${oneLine(enquiry.service)}`,
        `Area: ${oneLine(enquiry.area)}`,
        "",
        enquiry.details,
        "",
        APP_BASE_URL ? `Open: ${APP_BASE_URL.replace(/\/$/, "")}/admin/enquiries` : "",
      ].join("\n"),
    });
  } catch (error) {
    console.error(`Enquiry alert failed for ${enquiry.reference}:`, error instanceof Error ? error.message : "unknown error");
  }
}

/** Sends a transactional customer email (quote follow-up, review request, seasonal recall) when SMTP is configured. */
export async function sendCustomerEmail(opts: { to: string; subject: string; text: string }): Promise<boolean> {
  const to = opts.to.trim().toLowerCase();
  if (!to || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) return false;
  const mailer = makeTransport();
  if (!mailer) return false;
  try {
    await mailer.transport.sendMail({
      from: mailer.from,
      to,
      replyTo: process.env.NOTIFY_EMAIL || undefined,
      subject: oneLine(opts.subject),
      text: opts.text,
    });
    return true;
  } catch (error) {
    console.error("Customer email failed:", error instanceof Error ? error.message : "unknown error");
    return false;
  }
}
