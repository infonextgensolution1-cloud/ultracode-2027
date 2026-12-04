import { zar } from "@/lib/catalog";

// Prepared customer messages. Nothing is sent until the owner presses send in WhatsApp or the mail app.
export function whatsappUrl(phone: unknown, message: string): string {
  let digits = String(phone ?? "").replace(/\D/g, "");
  if (digits.startsWith("00")) digits = digits.slice(2);
  else if (digits.startsWith("0")) digits = "27" + digits.slice(1);
  return "https://wa.me/" + (digits.length >= 9 ? digits : "") + "?text=" + encodeURIComponent(message);
}
export function mailtoUrl(email: unknown, subject: string, message: string): string {
  return "mailto:" + encodeURIComponent(String(email ?? "")).replace("%40", "@") + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(message);
}
const sign = "\n\nNextGen Solar\n063 138 7945";
export const quoteMessage = (name: unknown, reference: unknown, url: string) =>
  `Hi ${name}, here is your NextGen Solar quotation ${reference}. View, save or accept it here: ${url}` + sign;
export const followUpMessage = (name: unknown, reference: unknown, amount: unknown) =>
  `Hi ${name}, just following up on NextGen Solar quotation ${reference} for ${zar(amount)}. Do you have any questions?` + sign;
export const invoiceMessage = (name: unknown, reference: unknown, balance: unknown, due: unknown) =>
  `Hi ${name}, a reminder that ${zar(balance)} is outstanding on NextGen Solar invoice ${reference}${due ? " (due " + due + ")" : ""}. Please use ${reference} as your payment reference. Thank you.` + sign;
export const paymentReminder = (tone: string, name: unknown, reference: unknown, balance: unknown, due: unknown) => {
  const owed = `${zar(balance)} on NextGen Solar invoice ${reference}${due ? " (due " + due + ")" : ""}`;
  const body = tone === "Final notice" ? `this is a final reminder: ${owed} is still unpaid. Please settle it within 7 days or contact us today.`
    : tone === "Firm" ? `${owed} is now overdue. Please arrange payment this week and send us the proof of payment.`
    : `a friendly reminder about ${owed}.`;
  return `Hi ${name}, ${body} Use ${reference} as your payment reference. Thank you.` + sign;
};
export const quoteStepMessage = (step: string, name: unknown, reference: unknown, amount: unknown) => {
  const body = step === "Day 10" ? "should we keep it open for you, or close it for now?" : step === "Day 5" ? "we can adjust the scope or answer any questions. Would you like to book a date?" : "did it reach you, and do you have any questions?";
  return `Hi ${name}, about NextGen Solar quotation ${reference} for ${zar(amount)}: ${body}` + sign;
};
export const maintenanceMessage = (name: unknown, service: unknown, due: unknown) =>
  `Hi ${name}, your ${service} maintenance is due on ${due}. Which day suits you?` + sign;
export const thankYouMessage = (name: unknown, service: unknown) =>
  `Hi ${name}, thank you for choosing NextGen Solar for your ${service}. Is everything to your satisfaction? If so, we would really appreciate a short review.` + sign;
export const reorderMessage = (supplier: unknown, lines: string[]) =>
  `Hi ${supplier}, please quote and confirm availability for:\n${lines.join("\n")}` + sign;
