"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { readAttributionSource } from "@/components/AttributionTracker";

const ENDPOINT = "/api/analytics/event";

// Counts page views and WhatsApp / phone clicks on the public site. First-party only:
// no cookies, no IP addresses, no personal details. Skipped when Do Not Track is on.
function send(event: "page_view" | "whatsapp_click" | "call_click", path: string) {
  try {
    if (navigator.doNotTrack === "1" || (window as unknown as { doNotTrack?: string }).doNotTrack === "1") return;
    const device = window.matchMedia("(max-width: 767px)").matches ? "mobile" : "desktop";
    const payload = JSON.stringify({ event, path, source: readAttributionSource(), device });
    const body = new Blob([payload], { type: "application/json" });
    if (!navigator.sendBeacon || !navigator.sendBeacon(ENDPOINT, body)) {
      void fetch(ENDPOINT, { method: "POST", body: payload, headers: { "Content-Type": "application/json" }, keepalive: true });
    }
  } catch {
    // Never affect the visitor's page.
  }
}

export default function SiteAnalytics() {
  const pathname = usePathname();

  useEffect(() => {
    send("page_view", pathname || "/");
  }, [pathname]);

  useEffect(() => {
    function onClick(event: MouseEvent) {
      const target = event.target instanceof Element ? event.target.closest("a[href]") : null;
      if (!target) return;
      const href = target.getAttribute("href") || "";
      const path = window.location.pathname;
      if (/^tel:/i.test(href)) send("call_click", path);
      else if (/wa\.me\/|api\.whatsapp\.com|\/whatsapp-chat/i.test(href)) send("whatsapp_click", path);
    }
    document.addEventListener("click", onClick, { passive: true });
    return () => document.removeEventListener("click", onClick);
  }, []);

  return null;
}
