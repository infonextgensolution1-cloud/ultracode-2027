import type { MetadataRoute } from "next";
import { services, site } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = [
    "/", "/services", "/quote", "/contact", "/about", "/faq", "/price-list", "/maintenance-packages",
    "/body-corporate-maintenance", "/portfolio", "/gallery", "/before-after", "/privacy", "/terms",
    "/solar-panel-cleaning/helderberg",
    ...["strand", "gordons-bay", "somerset-west"].map(area => "/property-maintenance/" + area),
    ...services.map(service => "/services/" + service.slug),
  ];
  return paths.map(path => ({ url: site.url + path }));
}
