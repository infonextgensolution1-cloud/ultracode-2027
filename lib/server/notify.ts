import "server-only";
import nodemailer from "nodemailer";

export type EnquiryAlert = {
  reference: string; customer: string; phone: string; email: string; service: string; area: string; details: string;
};

const oneLine = (value: string) => value.replace(/[\r\n]+/g, " ").trim();

/** Emails the owner about a new website enquiry. Never throws: the enquiry is already saved. */
export async function sendEnquiryAlert(enquiry: EnquiryAlert): Promise<void> {
  const { SMTP_HOST, SMTP_USER, SMTP_PASSWORD, SMTP_FROM, NOTIFY_EMAIL, APP_BASE_URL } = process.env;
  const port = Number(process.env.SMTP_PORT || 587);
  if (!SMTP_HOST || !SMTP_FROM || !NOTIFY_EMAIL) {
    console.warn("Enquiry alert not sent: set SMTP_HOST, SMTP_FROM and NOTIFY_EMAIL.");
    return;
  }
  try {
    const transport = nodemailer.createTransport({
      host: SMTP_HOST,
      port,
      secure: port === 465,
      // Credentials must never cross the network unencrypted.
      requireTLS: port !== 465 && Boolean(SMTP_USER),
      auth: SMTP_USER ? { user: SMTP_USER, pass: SMTP_PASSWORD || "" } : undefined,
      connectionTimeout: 8000,
      greetingTimeout: 8000,
      socketTimeout: 15000,
    });
    await transport.sendMail({
      from: SMTP_FROM,
      to: NOTIFY_EMAIL,
      replyTo: enquiry.email || undefined,
      subject: oneLine(`New enquiry ${enquiry.reference}: ${enquiry.service} (${enquiry.area})`),
      text: [
        `Reference: ${enquiry.reference}`,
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
