// Real NextGen Solar project photography bundled from nextgensolarmaintenance.co.za
// so every public page, hero slide, service card, and gallery displays authentic
// Helderberg & Western Cape fieldwork even before database slots are queried.

export const FALLBACK_SERVICE_IMAGES: Record<string, string> = {
  "solar-panel-cleaning": "/site-media/service-solar-panel-cleaning.jpg",
  painting: "/site-media/service-painting.jpg",
  waterproofing: "/site-media/service-waterproofing.jpg",
  paving: "/site-media/service-paving.jpg",
  plumbing: "/site-media/service-plumbing.jpg",
  electrical: "/site-media/service-electrical.jpg",
  "pool-fibre-lining": "/site-media/service-pool-fibre-lining.jpg",
  "high-pressure-cleaning": "/site-media/service-high-pressure-cleaning.jpg",
  "rubble-removal": "/site-media/service-rubble-removal.jpg",
  "steelwork-welding": "/site-media/service-steelwork-welding.jpg",
  handyman: "/site-media/service-handyman.jpg",
  "subcontractor-work": "/site-media/service-subcontractor-work.jpg",
};

export type StockGalleryPhoto = {
  image_url: string;
  caption: string;
  service_slug: string;
  is_stock: true;
};

export const FALLBACK_HERO_SLIDES = [
  {
    image_url: "/site-media/hero-slide-01.jpg",
    alt_text: "Large rooftop solar panel array being cleaned beside a Spar store",
    caption: "Solar Panel Cleaning – 178 Panels, Bot River",
  },
  {
    image_url: "/site-media/hero-slide-02.jpg",
    alt_text: "Rows of ground-mounted solar panels on a rural property during cleaning",
    caption: "Ground-Mount Solar Cleaning",
  },
  {
    image_url: "/site-media/hero-slide-03.jpg",
    alt_text: "Black solar panels on a large roof with soft-wash brushes and a worker, hills behind",
    caption: "Solar Panel Cleaning – Helderberg",
  },
  {
    image_url: "/site-media/hero-slide-04.jpg",
    alt_text: "Rotating soft brushes cleaning solar panels on a commercial roof",
    caption: "Commercial Rooftop Solar Soft Wash",
  },
  {
    image_url: "/site-media/hero-slide-05.jpg",
    alt_text: "Three banks of ground-mounted solar panels in a rural valley",
    caption: "Rural Solar Array Maintenance",
  },
  {
    image_url: "/site-media/hero-slide-06.jpg",
    alt_text: "Worker cleaning rooftop solar panels at a Spar retail centre",
    caption: "Commercial Solar Panel Cleaning",
  },
  {
    image_url: "/site-media/hero-slide-07.jpg",
    alt_text: "Freshly painted house exterior with pool below the mountain in Gordon's Bay",
    caption: "Exterior Premium Painting – Gordon's Bay",
  },
  {
    image_url: "/site-media/hero-slide-08.jpg",
    alt_text: "Distribution board, prepaid meter, white conduit and plug points on a wall",
    caption: "Electrical Distribution & Conduit Installation",
  },
  {
    image_url: "/site-media/hero-slide-09.jpg",
    alt_text: "Varnished timber screen behind a trimmed hedge at a Gordon's Bay home",
    caption: "Handyman Varnishing – Gordon's Bay",
  },
  {
    image_url: "/site-media/hero-slide-10.jpg",
    alt_text: "Painted living room with a taupe feature wall around a built-in braai",
    caption: "Interior Premium Painting Finish",
  },
  {
    image_url: "/site-media/hero-slide-11.jpg",
    alt_text: "Freshly painted grey room with tiled floor and white skirting",
    caption: "Premium Interior Painting – Somerset West",
  },
  {
    image_url: "/site-media/hero-slide-12.jpg",
    alt_text: "Bright white painted passage with curtains and leather chairs",
    caption: "Interior Painting & Finishing",
  },
];

export const FALLBACK_SLOT_PHOTOS: Record<string, StockGalleryPhoto> = {
  hero_solar: {
    image_url: "/site-media/slot-solar-somerset-west.jpg",
    caption: "Solar Panel Cleaning – Somerset West",
    service_slug: "solar-panel-cleaning",
    is_stock: true,
  },
  hero_feature: {
    image_url: "/site-media/slot-body-corporate.jpg",
    caption: "Interior Premium Painting Finish",
    service_slug: "painting",
    is_stock: true,
  },
  mission_left: {
    image_url: "/site-media/slot-why-solar.jpg",
    caption: "Solar Panel Cleaning Service",
    service_slug: "solar-panel-cleaning",
    is_stock: true,
  },
  mission_right: {
    image_url: "/site-media/slot-final-cta.jpg",
    caption: "Rooftop Solar Panel Cleaning",
    service_slug: "solar-panel-cleaning",
    is_stock: true,
  },
  solar_service_feature: {
    image_url: "/site-media/slot-solar-somerset-west.jpg",
    caption: "Solar Panel Cleaning – Somerset West",
    service_slug: "solar-panel-cleaning",
    is_stock: true,
  },
  maintenance_high_pressure: {
    image_url: FALLBACK_SERVICE_IMAGES["high-pressure-cleaning"],
    caption: "Driveway & Exterior Cleaning – Gordon's Bay",
    service_slug: "high-pressure-cleaning",
    is_stock: true,
  },
  maintenance_painting: {
    image_url: "/site-media/exterior-gordons-bay.jpg",
    caption: "Exterior Premium Painting – Gordon's Bay",
    service_slug: "painting",
    is_stock: true,
  },
  maintenance_paving: {
    image_url: "/site-media/paving-cosmos-mews.jpg",
    caption: "Paving Service – Cosmos Mews, Strand",
    service_slug: "paving",
    is_stock: true,
  },
  body_corporate_hero: {
    image_url: "/site-media/renovation-cosmos-mews.jpg",
    caption: "Complex Maintenance – Cosmos Mews, Strand",
    service_slug: "waterproofing",
    is_stock: true,
  },
  body_corporate_cleaning: {
    image_url: FALLBACK_SERVICE_IMAGES["high-pressure-cleaning"],
    caption: "High-Pressure Cleaning",
    service_slug: "high-pressure-cleaning",
    is_stock: true,
  },
  body_corporate_painting: {
    image_url: "/site-media/exterior-gordons-bay.jpg",
    caption: "Exterior Painting",
    service_slug: "painting",
    is_stock: true,
  },
  body_corporate_paving: {
    image_url: "/site-media/paving-cosmos-mews.jpg",
    caption: "Complex Paving – Strand",
    service_slug: "paving",
    is_stock: true,
  },
};

export const FALLBACK_GALLERY_PHOTOS: StockGalleryPhoto[] = [
  {
    image_url: "/site-media/hero-slide-01.jpg",
    caption: "Solar Panel Cleaning – 178 Panels, Bot River",
    service_slug: "solar-panel-cleaning",
    is_stock: true,
  },
  {
    image_url: "/site-media/exterior-gordons-bay.jpg",
    caption: "Exterior Premium Painting – Gordon's Bay",
    service_slug: "painting",
    is_stock: true,
  },
  {
    image_url: "/site-media/service-waterproofing.jpg",
    caption: "Roof & Floor Waterproofing Membrane",
    service_slug: "waterproofing",
    is_stock: true,
  },
  {
    image_url: "/site-media/paving-cosmos-mews.jpg",
    caption: "Paving Service – Cosmos Mews, Strand",
    service_slug: "paving",
    is_stock: true,
  },
  {
    image_url: "/site-media/service-pool-fibre-lining.jpg",
    caption: "Pool Relining – Canal Walk",
    service_slug: "pool-fibre-lining",
    is_stock: true,
  },
  {
    image_url: "/site-media/service-high-pressure-cleaning.jpg",
    caption: "Driveway & Exterior Cleaning – Gordon's Bay",
    service_slug: "high-pressure-cleaning",
    is_stock: true,
  },
  {
    image_url: "/site-media/service-steelwork-welding.jpg",
    caption: "Covered Poolside Patio Steelwork",
    service_slug: "steelwork-welding",
    is_stock: true,
  },
  {
    image_url: "/site-media/handyman-security-gate.jpg",
    caption: "Handyman Service – Remounted Security Gate",
    service_slug: "handyman",
    is_stock: true,
  },
];
