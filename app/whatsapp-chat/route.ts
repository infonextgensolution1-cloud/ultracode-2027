import { NextRequest, NextResponse } from "next/server";
import { site } from "@/lib/site";

const DEFAULT_MESSAGE =
  "Hi NextGen, I'd like to enquire about your services and request a quote. Please assist me.";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Desktop browsers go straight to WhatsApp Web to avoid the api.whatsapp.com
 * desktop-app hand-off page. Mobile browsers retain the official wa.me deep link
 * so installed WhatsApp apps can open normally.
 */
export function GET(request: NextRequest) {
  const rawMessage = request.nextUrl.searchParams.get("text");
  const message = (rawMessage?.trim() || DEFAULT_MESSAGE).slice(0, 1200);
  const encodedMessage = encodeURIComponent(message);
  const userAgent = request.headers.get("user-agent") ?? "";
  const isMobile = /Android|iPhone|iPad|iPod|Mobile|IEMobile|Opera Mini/i.test(userAgent);

  const destination = isMobile
    ? `https://wa.me/${site.whatsapp}?text=${encodedMessage}`
    : `https://web.whatsapp.com/send/?phone=${site.whatsapp}&text=${encodedMessage}`;

  return NextResponse.redirect(destination, 302);
}
