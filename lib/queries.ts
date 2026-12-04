import {
  FALLBACK_GALLERY_PHOTOS,
  FALLBACK_HERO_SLIDES,
  FALLBACK_SERVICE_IMAGES,
  FALLBACK_SLOT_PHOTOS,
} from "./fallback-images";
import { rows as dbRows } from "./server/db";
import { NGMS_WEBSITE_MEDIA_SLOTS } from "./ngms-media-slots";

export type HeroSlide = { image_url: string; alt_text: string; caption: string | null };
export type GalleryPhoto = { id: string; image_url: string; caption: string | null; service_slug: string | null; is_stock?: boolean };
export type BeforeAfter = { service_slug: string | null; location: string; caption: string | null; before_image_url: string; after_image_url: string };
export type Post = { title: string; slug: string; type: string | null; excerpt: string | null; content: string | null };

// Pictures come from the admin Media Library. Only published images are shown.
// To place an image, give it a tag equal to the website position, for example
// "hero_slide_01", "hero_solar", "service_card_painting" or "portfolio_photo_01".
type PublishedRow = { id: string; original_name: string; category: string; alt_text: string; tags: string[] };

async function publishedImages(): Promise<PublishedRow[]> {
  const items = await dbRows(
    "SELECT id,original_name,category,alt_text,tags_json FROM media_assets WHERE is_published=1 AND content_type LIKE 'image/%' ORDER BY created_at DESC, id DESC LIMIT 300",
  );
  return items.map((item) => {
    let tags: string[] = [];
    try { tags = JSON.parse(String(item.tags_json || "[]")); } catch { tags = []; }
    return { id: String(item.id), original_name: String(item.original_name), category: String(item.category), alt_text: String(item.alt_text || ""), tags };
  });
}

const mediaSrc = (id: string) => "/api/media/" + encodeURIComponent(id);
const captionOf = (item: PublishedRow) => item.alt_text || item.original_name || "NextGen Solar project photo";

/** Newest published image for each requested position tag. */
async function imagesBySlot(keys: string[]): Promise<Map<string, PublishedRow>> {
  const found = new Map<string, PublishedRow>();
  const images = await publishedImages();
  for (const key of keys) {
    const match = images.find((item) => item.tags.includes(key));
    if (match) found.set(key, match);
  }
  return found;
}

const slotKeys = (section: string) => NGMS_WEBSITE_MEDIA_SLOTS.filter((slot) => slot.section_key === section).map((slot) => slot.slot_key);

export async function getHeroSlides(): Promise<HeroSlide[]> {
  try {
    // Slides arranged on the admin "Homepage slides" screen come first.
    const managed = await dbRows(
      "SELECT s.title,m.id,m.alt_text FROM homepage_slides s JOIN media_assets m ON m.id=s.media_id WHERE s.is_active=1 AND m.is_published=1 AND m.content_type LIKE 'image/%' ORDER BY s.sort_order,s.created_at LIMIT 12",
    );
    if (managed.length) {
      return managed.map((item) => ({ image_url: mediaSrc(String(item.id)), alt_text: String(item.alt_text || item.title), caption: String(item.title) }));
    }
    const keys = slotKeys("hero_slides");
    const found = await imagesBySlot(keys);
    if (found.size) {
      return keys.flatMap((key) => {
        const item = found.get(key);
        return item ? [{ image_url: mediaSrc(item.id), alt_text: captionOf(item), caption: captionOf(item) }] : [];
      });
    }
  } catch (error) {
    console.error("NextGen Solar homepage hero media lookup failed; using bundled fallbacks:", error);
  }
  return FALLBACK_HERO_SLIDES;
}

export async function getGalleryPhotos(limit = 24): Promise<GalleryPhoto[]> {
  const safeLimit = Math.max(1, Math.min(60, Math.floor(Number(limit) || 24)));
  try {
    const items = (await publishedImages()).filter((item) => item.category === "Project Photos" || item.tags.includes("gallery")).slice(0, safeLimit);
    if (items.length) {
      return items.map((item) => ({ id: item.id, image_url: mediaSrc(item.id), caption: captionOf(item), service_slug: null, is_stock: false }));
    }
  } catch (error) {
    console.error("NextGen Solar public gallery media lookup failed; using bundled fallbacks:", error);
  }
  return FALLBACK_GALLERY_PHOTOS.slice(0, safeLimit).map((photo, index) => ({ ...photo, id: "fallback-gallery-" + String(index + 1) }));
}

export type PortfolioPhoto = { id: string; slot_key: string; image_url: string; caption: string | null; alt_text: string | null };

export async function getPortfolioPhotos(limit = 12): Promise<PortfolioPhoto[]> {
  const safeLimit = Math.max(1, Math.min(12, Math.floor(Number(limit) || 12)));
  const toPhoto = (id: string, key: string, caption: string, alt: string): PortfolioPhoto => ({ id, slot_key: key, image_url: mediaSrc(id), caption, alt_text: alt });
  try {
    // Photos placed by tag come first, then published admin projects, then the "Portfolio" category.
    const output: PortfolioPhoto[] = [];
    const keys = slotKeys("portfolio");
    const found = await imagesBySlot(keys);
    for (const key of keys) {
      const item = found.get(key);
      if (item) output.push(toPhoto(item.id, key, captionOf(item), captionOf(item)));
    }
    const projectPhotos = await dbRows(
      "SELECT m.id,m.alt_text,p.title FROM project_photos pp JOIN projects p ON p.id=pp.project_id JOIN media_assets m ON m.id=pp.media_id WHERE p.status='Published' AND m.is_published=1 AND m.content_type LIKE 'image/%' ORDER BY p.completed_at DESC,p.created_at DESC,pp.sort_order LIMIT 24",
    );
    for (const item of projectPhotos) output.push(toPhoto(String(item.id), "project", String(item.title), String(item.alt_text || item.title)));
    for (const item of (await publishedImages()).filter((image) => image.category === "Portfolio")) {
      output.push(toPhoto(item.id, "portfolio", captionOf(item), captionOf(item)));
    }
    return output.filter((photo, index) => output.findIndex((other) => other.id === photo.id) === index).slice(0, safeLimit);
  } catch (error) {
    console.error("NextGen Solar Portfolio photo lookup failed; no stock project photos will be shown:", error);
    return [];
  }
}

export async function getSlotPhotos(slots: string[]): Promise<Record<string, GalleryPhoto>> {
  const requested = Array.from(new Set(slots.filter((slot) => Object.prototype.hasOwnProperty.call(FALLBACK_SLOT_PHOTOS, slot))));
  const result = Object.fromEntries(
    requested.map((slot) => [slot, { ...FALLBACK_SLOT_PHOTOS[slot], id: "fallback-" + slot }]),
  ) as Record<string, GalleryPhoto>;
  if (!requested.length) return {};
  try {
    for (const [slot, item] of await imagesBySlot(requested)) {
      result[slot] = { id: item.id, image_url: mediaSrc(item.id), caption: captionOf(item), service_slug: null, is_stock: false };
    }
  } catch (error) {
    console.error("NextGen Solar website slot media lookup failed; using bundled fallbacks:", error);
  }
  return result;
}

export async function getBeforeAfter(): Promise<BeforeAfter[]> { return []; }
export async function getPosts(): Promise<Post[]> { return []; }
export async function getPost(_slug: string): Promise<Post | null> { return null; }
export async function getServiceImages(): Promise<Record<string, string>> {
  const resolved: Record<string, string> = { ...FALLBACK_SERVICE_IMAGES };
  try {
    for (const [key, item] of await imagesBySlot(slotKeys("service_cards"))) {
      const slug = key.slice("service_card_".length);
      if (Object.prototype.hasOwnProperty.call(resolved, slug)) resolved[slug] = mediaSrc(item.id);
    }
  } catch (error) {
    console.error("NextGen Solar service-card media lookup failed; using bundled fallbacks:", error);
  }
  return resolved;
}
