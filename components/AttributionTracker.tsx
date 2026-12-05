"use client";

import { useEffect } from "react";

const STORAGE_KEY = "ngs_attribution_source";

function sanitiseSource(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9:_/-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
}

export function readAttributionSource(defaultSource = "website"): string {
  if (typeof window === "undefined") return defaultSource;
  try {
    const saved = sessionStorage.getItem(STORAGE_KEY);
    if (saved) return sanitiseSource(saved) || defaultSource;
  } catch {
    // ignore storage restrictions
  }
  return defaultSource;
}

export default function AttributionTracker() {
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const utmSource = params.get("utm_source") || "";
      const utmCampaign = params.get("utm_campaign") || "";
      let detected = "";

      if (utmSource || utmCampaign) {
        detected = [utmSource || "campaign", utmCampaign].filter(Boolean).join(":");
      } else if (params.get("fbclid")) {
        detected = "facebook-ads";
      } else if (params.get("gclid")) {
        detected = "google-ads";
      } else if (!sessionStorage.getItem(STORAGE_KEY) && document.referrer) {
        const ref = document.referrer.toLowerCase();
        if (ref.includes("facebook.") || ref.includes("fb.")) detected = "facebook";
        else if (ref.includes("instagram.")) detected = "instagram";
        else if (ref.includes("google.")) detected = "google-search";
      }

      if (detected) {
        sessionStorage.setItem(STORAGE_KEY, sanitiseSource(detected));
      }
    } catch {
      // ignore storage restrictions
    }
  }, []);

  return null;
}
