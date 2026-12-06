# NGMS public homepage: design direction

Applies to the public homepage at `/` (`app/(site)/page.tsx`, `components/home2027/*`) and to the shared `.ngx` styles.

## Direction: signal industrial

A black, workshop-grade look: confident condensed headlines, hairline rules, real project photography and one loud action colour. It should read as a working team that is easy to contact, not as a template.

## Colour

| Role | Token | Value | Use |
| --- | --- | --- | --- |
| Header and base | `--ink` | `#0a0b0d` | Black header band, page base |
| Panel | `--panel` | `#171a20` | Cards, form fields |
| Primary action | `--orange` | `#ff5514` | Main buttons, key headline words, active states |
| Hover / deep | `--orange-hi`, `--orange-deep` | `#ff6a2b`, `#c73a00` | Hover and pressed states |
| Accent (restrained) | `--lime` | `#b7ff00` | Focus rings and the availability dot only |
| Text on dark | `--txt-d` | `#f6f5f2` | Body and headings |
| Muted text | `--mut-d` | `#a6aab3` | Supporting copy (min 4.5:1 on `--ink`) |
| WhatsApp | `--wa` | `#25d366` | WhatsApp actions only |

Rules:
- No pink, magenta or purple anywhere.
- Headers are black with clearly visible white text.
- Orange text on black is for large headline words only; body copy stays white or muted grey.
- Lime is never used for body text or large fills.

## Typography

- Display: condensed, heavy, uppercase (`--display`), line-height 0.92–0.96.
- Body: `--body` at 16px, line-height 1.6, measure about 48–65 characters.
- Section labels: 12px, uppercase, letter-spaced, with an orange rule.

## Components

- **Buttons:** one orange primary per view (Get a free quote). Secondary buttons are outlined. Every button is at least 44px tall and has a visible focus ring.
- **Service cards:** consistent size and structure: photo, number, title, one-line summary, "Quote this" link. The orange top rule appears on hover and focus.
- **Photo frames:** square corners, a single orange corner bracket, captions in white on a dark scrim.
- **WhatsApp:** always opens `wa.me` (WhatsApp), never a static page.

## Layout

- Max content width 1320px, gutters `clamp(18px, 4vw, 48px)`.
- Sections alternate `--ink` and `--dark`, separated by hairline rules.
- Mobile first. The fixed bottom call and WhatsApp bar stays on phones.

## Accessibility

- WCAG AA contrast for all text.
- Keyboard: visible `:focus-visible` ring in lime (2px, offset 2px) on every interactive element.
- `prefers-reduced-motion` stops the hero slideshow and reveal motion.

## Must not change

Routes, canonical and SEO metadata, quotation and enquiry forms, API calls, WhatsApp and `tel:` links, admin-managed picture slots (`lib/ngms-media-slots.ts`), and the approved hero headline "One call. All solutions."
