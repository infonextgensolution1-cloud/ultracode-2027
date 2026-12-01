import { mailtoUrl, whatsappUrl } from "@/lib/messages";

export default function SendButtons({ phone, email, subject, message }: { phone: unknown; email: unknown; subject: string; message: string }) {
  return <span className="quote-send">
    <a className="button button-small button-orange" href={whatsappUrl(phone, message)} target="_blank" rel="noopener noreferrer">WhatsApp</a>
    <a className="button button-small button-outline button-dark-outline" href={mailtoUrl(email, subject, message)}>Email</a>
  </span>;
}
