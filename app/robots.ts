import type { MetadataRoute } from "next";
import { site } from "@/lib/office-site";

export default function robots(): MetadataRoute.Robots {
  if (!site.indexable) return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api/", "/portal", "/quote/", "/track/", "/maintenance/", "/setup", "/login", "/design-lab"] },
    sitemap: site.url + "/sitemap.xml",
  };
}
