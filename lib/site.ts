// lib/site.ts — central business details for NextGen Solar

export const site = {
  name: "NextGen Solar Clean & Maintenance Solutions",
  shortName: "NextGen Solar",
  domain: "nextgensolarmaintenance.co.za",
  url: "https://www.nextgensolarmaintenance.co.za",
  phone: "+27631387945",
  phoneDisplay: "063 138 7945",
  whatsapp: "27631387945",
  email: "info.nextgensolution1@gmail.com",
  region: "Helderberg Basin, Western Cape",
  serviceAreas: [
    "Strand",
    "Gordon's Bay",
    "Somerset West",
    "Kleinmond",
    "Grabouw",
    "Elgin",
    "Bot River",
    "Overberg",
    "Stellenbosch",
    "Paarl",
    "Worcester",
    "Cape Town",
  ],
};

// One fixed WhatsApp destination for every site-wide CTA.
export const WHATSAPP_URL = `https://wa.me/${site.whatsapp}`;

// Keep the optional argument for backwards compatibility with existing pages.
// All links intentionally open the same direct chat without page-specific text.
export function whatsappLink(message = "Hi NextGen Solar, I would like to request a quote."): string {
  return `/whatsapp-chat?text=${encodeURIComponent(message)}`;
}

// Aliases so common import names all work
export const SITE = site;
export const siteConfig = site;
export const waLink = whatsappLink;
export default site;
