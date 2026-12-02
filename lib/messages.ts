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
const sign = "\n\nNextGen Maintenance Solutions\n063 138 7945";
export const quoteMessage = (name: unknown, reference: unknown, url: string) =>
  `Hi ${name}, here is your NGMS quotation ${reference}. View, save or accept it here: ${url}` + sign;
export const followUpMessage = (name: unknown, reference: unknown, amount: unknown) =>
  `Hi ${name}, just following up on NGMS quotation ${reference} for ${zar(amount)}. Do you have any questions?` + sign;
export const invoiceMessage = (name: unknown, reference: unknown, balance: unknown, due: unknown) =>
  `Hi ${name}, a reminder that ${zar(balance)} is outstanding on NGMS invoice ${reference}${due ? " (due " + due + ")" : ""}. Please use ${reference} as your payment reference. Thank you.` + sign;
