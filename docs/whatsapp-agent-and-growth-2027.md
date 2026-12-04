# NextGen Solar — 2027 Growth, Automation & WhatsApp Agent Playbook

**Source of Truth Repository:** `ultracode-2027`  
**Public Website:** https://www.nextgensolarmaintenance.co.za  
**Business Admin Dashboard:** https://nextgen.getmaintenance.co.za/admin  
**Phone / WhatsApp:** 063 138 7945 (`+27631387945`)  
**Email:** `info.nextgensolution1@gmail.com`  
**Hours:** Mon–Sat · 07:00–19:00  
**Core Service Area (R0 Callout):** Strand · Gordon’s Bay · Somerset West  
**Extended Area (R350 Callout):** Kleinmond · Grabouw & Elgin · Bot River · Stellenbosch · Paarl · Worcester · Cape Town

---

## Part 1: 10 High-ROI Upgrades for Automation, Lead Generation & Google Visibility

### 1. Instant WhatsApp Cloud API Webhook → Auto-CRM Enquiry + Photo Intake
- **Why:** Currently `/whatsapp-chat` opens WhatsApp, and staff manually enter leads into `/admin/enquiries`. Connecting the official Meta WhatsApp Cloud API webhook (`/api/webhooks/whatsapp`) automatically creates a scored Customer + Enquiry record in MariaDB the moment a homeowner sends a roof/wall photo, attaches the photo to `media_assets`, and replies within 5 seconds.
- **Impact:** Zero lost after-hours leads; 3× faster response time (the #1 driver of local trade win-rates).

### 2. Automated Google Business Profile (GBP) Review Engine + Live `AggregateRating` Schema
- **Why:** Your Admin Planner already prepares a post-job thank-you message, and `lib/google-reviews.ts` reads live Google reviews. Automating a WhatsApp + SMS review nudge **24 hours after an invoice is marked Paid** (with direct Google review link + photo upload prompt mentioning the suburb and trade, e.g. *"solar panel cleaning in Somerset West"*) compounds local Map Pack rankings rapidly.
- **SEO Boost:** Once Google Place ID & API key are set on HostAfrica, output `aggregateRating` inside `localBusinessJsonLd` in `app/(site)/layout.tsx` for gold star snippets in Google Search.

### 3. Automated 4-Month Solar Clean & Annual Waterproofing Recall Engine
- **Why:** Helderberg coastal salt spray and pine/pollen build-up require solar cleaning every 4–6 months, and flat roofs need pre-winter inspection in March/April.
- **Automation:** Add a daily HostAfrica cron endpoint (`/api/cron/recalls`) scanning completed Solar Cleaning jobs 120 days ago and Waterproofing/Gutter jobs every March, automatically queueing a personalised WhatsApp recall with the **15% Maintenance Plan** upgrade offer.

### 4. Per-Suburb × Per-Trade Programmatic Local Landing Pages + `Service` & `FAQPage` JSON-LD
- **Why:** You already have `app/(site)/(marketing)/services/[slug]/[suburb]/page.tsx` (84+ static routes) and `/solar-panel-cleaning/[location]`. Flipping `SITE_INDEXABLE=true` on production, submitting `https://www.nextgensolarmaintenance.co.za/sitemap.xml` in Google Search Console, and injecting structured `Service` + `FAQPage` + `BreadcrumbList` JSON-LD on every suburb page captures high-intent searches like *"waterproofing Somerset West"*, *"solar panel cleaning Strand"*, and *"paving Gordon's Bay"*.

### 5. Admin Media Library → Automatic Website Portfolio & Google Business Post Sync
- **Why:** Your team already captures Before & After job photos in `/admin/job-photos/[id]`. Adding a **"Publish to Portfolio + GBP"** toggle when a job is completed turns real Helderberg fieldwork into fresh geo-tagged web content every week without extra marketing admin.

### 6. Automated Quote Follow-Up Cadence (Day 2 · Day 5 · Day 10)
- **Why:** `/admin/sales` already flags quotes at Day 2, 5, and 10. Upgrading this to an opt-in automated WhatsApp/email sequence (Day 2: *"Did you have any questions on scope?"*, Day 5: *"We have a crew in [Suburb] this week"*, Day 10: *"Shall we keep your slot open?"*) typically recovers 18–25% of stalled residential quotes.

### 7. One-Click Online Quote Acceptance → Instant 70% Deposit Invoice & PayFast / Yoco Link
- **Why:** `/quote/[token]` already lets a customer accept a quote and creates a Job. Automatically generating the **70% Deposit Invoice** with an instant EFT / PayFast / Yoco payment link on the confirmation screen shortens time-to-deposit from days to minutes.

### 8. Body Corporate & Managing Agent Lead Magnet ("Free Annual Complex Maintenance Audit")
- **Why:** One body corporate contract in Strand or Somerset West equals 15–40 residential jobs in recurring annual value (solar arrays, boundary walls, waterproofing, paving, high-pressure cleaning).
- **Upgrade:** Add a dedicated **Trustee Audit PDF Generator** on `/body-corporate-maintenance` where trustees/managing agents enter complex name + unit count to book a free site walk-through and receive a sample trustee-ready maintenance schedule.

### 9. Interactive Multi-Trade Instant Estimator Widget (Lead-Capture Gate)
- **Why:** Visitors love instant ballpark numbers (`Solar Panel Count`, `Painting m²`, `Waterproofing m²`, `Paving m²`, `Pressure Clean m²`). Upgrading `/roi-calculator` into a full **Instant Property Estimator** that calculates the starting Rand range and sends the itemised breakdown to the visitor's WhatsApp captures phone numbers from price-shoppers before they bounce.

### 10. Meta (Facebook/Instagram) Lead Ads + Click-to-WhatsApp Conversion Tracking (`utm_*` → Admin Sales Win-Rate)
- **Why:** `/admin/sales` tracks **Win rate by enquiry source**. Passing `utm_source=facebook&utm_campaign=<service>` through `/contact` and `/whatsapp-chat` (tagging pre-filled WhatsApp messages or storing attribution in `enquiries.source`) lets you see inside `/admin/sales` exactly which of the 12 Facebook service flyers generates paid jobs — not just clicks.

---

## Part 2: WhatsApp AI / Staff Agent Training Brief

### Identity & Role
- **Business Name:** NextGen Solar (full legal/trading header: *NextGen Solar Clean & Maintenance Solutions*)
- **Slogan:** *One Call. All Solutions.*
- **Voice & Language:** South African English (`colour`, `meter/m²`, `geyser`, `bakkie load`, `body corporate`, `complex`). Warm, practical, accountable, concise — never robotic or pushy. Always quote in **South African Rand (`R`)**, clearly noting **excl. VAT** on starting rates.
- **Core Promise:** One accountable, owner-supervised local team across **12 trades** in the Helderberg Basin. Written, fixed quotes agreed before work starts. Before-and-after photos on completion.

### Golden Qualification Flow (4 Questions Max)
Whenever a customer messages on WhatsApp, collect these 4 items naturally (often in 1–2 messages):
1. **Trade / Problem:** What needs doing? (e.g. solar panel count, leaking parapet, driveway m², geyser issue).
2. **Photo / Video:** Ask them to snap 1–3 photos from ground level (or roof/problem area if safe). Most straightforward jobs are quoted **same-day from WhatsApp photos** without needing a site visit.
3. **Suburb / Town:** Confirm location to apply the **R0 Helderberg callout** (Strand, Gordon’s Bay, Somerset West) or **R350 extended callout** (Overberg, Kleinmond, Grabouw/Elgin, Bot River, Stellenbosch, Paarl, Worcester, Cape Town).
4. **Customer Name & Property Type:** Homeowner, Body Corporate / Trustee, or Business.

### Non-Negotiable Commercial & Operational Rules
1. **Starting Prices vs Final Fixed Quotes:** Always share starting rates transparently, and state that final fixed pricing depends on access, surface prep, and measurements — confirmed in writing before any work starts.
2. **Payment Terms:** **70% deposit** confirms the booking and covers materials; **30% balance** is due on completion after walkthrough/photos. Accepted: **EFT or cash**.
3. **First-Booking Offer (`NGX10`):** **10% off first booking** on painting, waterproofing, paving, plumbing, electrical, high-pressure cleaning, pool fibre lining, rubble removal, steelwork, and handyman (**excludes solar panel cleaning**).
4. **Solar Maintenance Plan Discount:** **15% off** + priority booking when scheduled every **4–6 months**.
5. **Cape Weather Policy:** Outdoor solar cleaning, painting, waterproofing, and paving are scheduled around rain and high wind at **no rescheduling fee** so coatings cure properly and roof work stays safe.
6. **When to Book a Free Site Walk-Through Instead of Photo Quote:** Multi-unit body corporates, full roof waterproofing/rebuilds, pool fibre lining, custom steelwork fabrication, or multi-trade renovations. Escalate immediately to the owner for a free Helderberg site assessment.

---

## Part 3: Copy-Paste WhatsApp Brochure

> **NEXTGEN SOLAR — ONE CALL. ALL SOLUTIONS.**  
> *Helderberg’s One-Team Property & Solar Maintenance Partner*
>
> Tired of chasing five different contractors? **NextGen Solar** coordinates **12 trades under one owner-supervised local crew** across **Strand, Gordon’s Bay & Somerset West (R0 Callout Fee)**.
>
> **OUR 12 TRADES & STARTING RATES (EXCL. VAT):**  
> ☀️ **01. Solar Panel Cleaning** — From **R550** (≤10 panels) · *15% off 4–6 month plan*  
> 🎨 **02. Interior & Exterior Painting** — From **R75/m²** (coastal-grade prep & 2 coats)  
> 💧 **03. Waterproofing & Damp** — From **R180/m²** (roofs, parapets, balconies, walls)  
> 🧱 **04. Paving** — From **R280/m²** (driveways, patios, walkways & re-levelling)  
> 🔧 **05. Plumbing** — From **R850** (call-out + 1 hr · leaks, geysers, taps, drains)  
> ⚡ **06. Electrical** — From **R950** (call-out + 1 hr · faults, DB boards, lighting)  
> 🏊 **07. Pool Fibre Lining** — From **R450/m²** (restore leaking pools, prep included)  
> 💦 **08. High-Pressure & Soft Wash** — From **R25/m²** (full exterior package **R2 200**)  
> 🚛 **09. Rubble Removal** — From **R1 800/load** (loaded & swept clean)  
> 🔥 **10. Steelwork & Welding** — From **R650/hr** (gates, railings, burglar bars)  
> 🛠️ **11. Handyman Services** — From **R380/hr** (min 2 hrs · gutter flush **R650**)  
> 🏗️ **12. Subcontractor Support** — Reliable multi-trade crews for builders & complexes
>
> **WHY PROPERTY OWNERS & TRUSTEES CHOOSE NEXTGEN SOLAR:**  
> ✓ Written, fixed itemised quotes — no surprise line items  
> ✓ Owner on site & accountable from quote to handover  
> ✓ Before-and-after photos sent on WhatsApp every job  
> ✓ **R0 Callout** in Strand, Gordon’s Bay & Somerset West (*R350 outside Helderberg*)  
> ✓ **10% OFF** your first non-solar booking with code **NGX10**
>
> 📸 **Reply with a photo + your suburb** for a same-day quote!  
> 📞 **063 138 7945** · 🌐 **https://www.nextgensolarmaintenance.co.za**

---

## Part 4: WhatsApp Business Catalog (Ready for WhatsApp Business Manager)

| Code | Item Name | Price (ZAR) | Short Description | Website Link |
|---|---|---:|---|---|
| `NGS-01A` | Solar Panel Cleaning (Up to 10 Panels) | R550 | Gentle warranty-safe soft wash, visual panel check & before/after photos. R0 Helderberg callout. Excl. VAT. | `https://www.nextgensolarmaintenance.co.za/services/solar-panel-cleaning` |
| `NGS-01B` | Solar Panel Cleaning (11–20 Panels) | R950 | Most popular residential solar wash (11–20 panels). Removes salt spray, dust & pollen. Before/after photos included. Excl. VAT. | `https://www.nextgensolarmaintenance.co.za/services/solar-panel-cleaning` |
| `NGS-01C` | Solar Panel Cleaning (21–30 Panels) | R1 350 | Large home / hybrid array soft wash (21–30 panels) + visual mounting/cell check + photos. Excl. VAT. | `https://www.nextgensolarmaintenance.co.za/services/solar-panel-cleaning` |
| `NGS-01D` | Solar Panel Cleaning (31–40 Panels) | R1 700 | Large residential / commercial array soft wash (31–40 panels; 41+ at R50/panel). Excl. VAT. | `https://www.nextgensolarmaintenance.co.za/services/solar-panel-cleaning` |
| `NGS-02` | Interior & Exterior Painting | R75 / m² | Proper crack prep, damp sealing & 2-coat acrylic/coastal-grade systems. Walls from R75/m², exteriors from R85/m². Excl. VAT. | `https://www.nextgensolarmaintenance.co.za/services/painting` |
| `NGS-03` | Roof, Balcony & Wall Waterproofing | R180 / m² | Liquid membrane (from R180/m²), torch-on bitumen (from R260/m²) & rising damp treatment (from R120/m²). Excl. VAT. | `https://www.nextgensolarmaintenance.co.za/services/waterproofing` |
| `NGS-04` | Driveways, Patios & Paving | R280 / m² | Compacted sub-base, drainage levels, new paving supply & lay (from R280/m²) or lifting & re-levelling. Excl. VAT. | `https://www.nextgensolarmaintenance.co.za/services/paving` |
| `NGS-05` | Plumbing Call-Out + 1 Hour | R850 | Leaks, burst pipes, geysers, valves, taps, toilets & blocked drains. R0 Helderberg callout surcharge. Excl. VAT. | `https://www.nextgensolarmaintenance.co.za/services/plumbing` |
| `NGS-06` | Electrical Call-Out + 1 Hour | R950 | Tripping breakers, DB boards, plugs, indoor/security lighting & solar/inverter support (COC extra if required). Excl. VAT. | `https://www.nextgensolarmaintenance.co.za/services/electrical` |
| `NGS-07` | Pool Fibre Lining | R450 / m² | Full surface prep + durable fibreglass lining to seal leaking marbelite or cracked pools without full replacement. Excl. VAT. | `https://www.nextgensolarmaintenance.co.za/services/pool-fibre-lining` |
| `NGS-08` | High-Pressure & Soft-Wash Cleaning | R25 / m² | Driveways (R28/m²), walls (R25/m²), roofs (R32/m²), or Full Single-Storey Exterior Package at R2 200. Excl. VAT. | `https://www.nextgensolarmaintenance.co.za/services/high-pressure-cleaning` |
| `NGS-09` | Rubble & Garden Clearance (Per Load) | R1 800 | Per bakkie load including loading labour, site sweep-up & responsible disposal. Excl. VAT. | `https://www.nextgensolarmaintenance.co.za/services/rubble-removal` |
| `NGS-10` | Steelwork & Welding | R650 / hr | Gates, tracks, hinges, railings, burglar bars, rust treatment & custom brackets (materials additional). Excl. VAT. | `https://www.nextgensolarmaintenance.co.za/services/steelwork-welding` |
| `NGS-11` | Handyman Services (2-Hr Min) | R380 / hr | Doors, locks, shelving, blinds, repairs & gutter cleaning/flush (R650 single-storey). Excl. VAT. | `https://www.nextgensolarmaintenance.co.za/services/handyman` |
| `NGS-12` | Body Corporate & Complex Plan | Free Audit | Quarterly & annual multi-trade upkeep for complexes across Strand, Somerset West & Gordon's Bay. One contractor, one invoice. | `https://www.nextgensolarmaintenance.co.za/body-corporate-maintenance` |

---

## Part 5: WhatsApp Auto-Reply & Quick-Reply Templates

### A. Instant Greeting Message (First-Time / 14-Day Inactive Contacts)
```text
Hi there 👋 Welcome to *NextGen Solar* — _One Call. All Solutions._

We handle solar panel cleaning and 11 property maintenance trades across Strand, Gordon’s Bay, Somerset West (R0 callout) and the wider Western Cape.

Reply with a number or *send a photo of the job*:
1️⃣ Solar Panel Cleaning quote (from R550)
2️⃣ Painting, Waterproofing or Paving quote
3️⃣ Plumbing, Electrical or Handyman repair
4️⃣ High-Pressure Cleaning, Pool Lining or Rubble Removal
5️⃣ Body Corporate / Complex site walk-through
6️⃣ View our full Price List

📸 *Fastest way:* Send 1–2 photos + your suburb and we’ll come back with a fixed written price (usually same day).
```

### B. Away / After-Hours Auto-Reply (Outside Mon–Sat 07:00–19:00 & Sundays)
```text
Thanks for messaging *NextGen Solar*! ☀️

Our crew’s office hours are *Mon–Sat, 07:00–19:00*. We’ve logged your message and will reply first thing at 07:00.

To jump the queue for a morning quote, drop:
📸 A photo of what needs doing
📍 Your suburb (e.g. Strand, Somerset West, Gordon’s Bay)
🔢 Panel count or rough size (if known)

Browse starting rates anytime: https://www.nextgensolarmaintenance.co.za/price-list
```

### C. WhatsApp Business Quick Replies (`/` Shortcuts)

- **`/solar`**
  ```text
  ☀️ *NextGen Solar — Panel Cleaning Rates (excl. VAT):*
  • Up to 10 panels: *R550*
  • 11–20 panels: *R950*
  • 21–30 panels: *R1 350*
  • 31–40 panels: *R1 700*
  • 41+ panels: *R50 / panel*
  • 4–6 Month Plan: *15% OFF* + priority booking

  Includes gentle warranty-safe soft wash, visual panel check & before/after photos. *R0 callout* in Strand, Gordon’s Bay & Somerset West!
  Send your *panel count + suburb + a quick roof photo* and we’ll book your slot.
  ```

- **`/prices`**
  ```text
  📋 *NextGen Solar Starting Rates (excl. VAT):*
  • Solar Cleaning: from *R550* (≤10 panels)
  • High-Pressure Cleaning: from *R25/m²* (Full exterior *R2 200*)
  • Painting (2 coats): Interior *R75–R110/m²* · Exterior *R85–R130/m²*
  • Waterproofing: Membrane *R180–R280/m²* · Torch-on *R260–R480/m²*
  • Paving (supply + lay): from *R280/m²*
  • Plumbing / Electrical (call-out + 1 hr): *R850* / *R950*
  • Pool Fibre Lining: from *R450/m²*
  • Rubble Removal: *R1 800* / bakkie load
  • Steelwork & Welding: *R650/hr* · Handyman: *R380/hr* (min 2 hrs)

  🎁 First non-solar booking? Quote *NGX10* for *10% OFF*!
  Full rate card: https://www.nextgensolarmaintenance.co.za/price-list
  ```

- **`/quote`**
  ```text
  Awesome — let’s get you a straight written quote! 📝
  Please send:
  1. *1–3 photos* of the area/job
  2. Your *suburb*
  3. Any *measurements or panel count* (rough is fine)
  For larger roofs, pools or complexes in the Helderberg, we also do a *free site walk-through*.
  ```

- **`/areas`**
  ```text
  📍 *Where NextGen Solar Works:*
  • *R0 Callout Fee:* Strand, Gordon’s Bay & Somerset West
  • *Flat R350 Callout:* Kleinmond, Grabouw & Elgin, Bot River, Stellenbosch, Paarl, Worcester & Cape Town
  ```

- **`/deposit`**
  ```text
  💳 *Booking & Payment Terms:*
  • *70% deposit* confirms your booking date and covers materials
  • *30% balance* is payable on completion once we walk through the finished work (and send before/after photos)
  • Payment via *EFT or cash*
  ```

- **`/complex`**
  ```text
  🏢 *Body Corporates & Security Complexes:*
  NextGen Solar acts as *one accountable contractor (one invoice)* for communal solar washes, painting, waterproofing, paving & pressure cleaning.
  We start with a *free site walk-through* and give the trustees a clear, written scope ready to table at your next meeting. Which complex and suburb are you in, and what’s top of the list?
  ```

- **`/weather`**
  ```text
  🌦️ *Weather Update:*
  Because we want coatings to cure properly and roof work to stay 100% safe, we’re moving outdoor bookings around rain/high wind at *no extra charge*. Here are the next clear slots for your job: [Insert 2 options] — which suits you best?
  ```

- **`/review`**
  ```text
  Hi [Name]! Thank you again for choosing *NextGen Solar* — we’ve attached your before-and-after photos above 📸
  If you’re happy with the work, a quick Google review helps local Helderberg homeowners find us:
  ⭐ [Paste Google Review Link]
  Shout anytime you need a hand with the property!
  ```

---

## Part 6: Facebook Ad Copy for All 12 Service Flyers (`public/facebook-flyers/01..12`)

Every flyer PNG (`1080×1350`, 4:5 vertical feed format) is saved in `public/facebook-flyers/`. Pair each image with **Click-to-WhatsApp** (`https://wa.me/27631387945`) or **Website Traffic** (`?utm_source=facebook&utm_medium=paid&utm_campaign=<slug>`):

1. **01 Solar Panel Cleaning (`01-solar-panel-cleaning.png`)**
   - **Primary Text:** Coastal salt, dust and pollen in the Helderberg quietly rob 15–25% of your solar output. ☀️ NextGen Solar cleans residential & complex arrays from **R550** (up to 10 panels) using a gentle warranty-safe soft wash — with before & after photos sent on WhatsApp. **R0 callout** in Strand, Gordon’s Bay & Somerset West!
   - **Headline:** Solar Panel Cleaning from R550 · R0 Helderberg Callout
   - **CTA Button:** Send WhatsApp Message

2. **02 Painting (`02-painting.png`)**
   - **Primary Text:** Peeling coastal walls or faded interiors? 🎨 Proper crack prep, damp sealing and coastal-grade 2-coat painting from **R75/m²** — planned around Cape weather with the owner on site. Claim **10% OFF** your first booking with code **NGX10**.
   - **Headline:** Interior & Exterior Painting · 10% Off First Booking
   - **CTA Button:** Send WhatsApp Message

3. **03 Waterproofing (`03-waterproofing.png`)**
   - **Primary Text:** Stop roof & parapet leaks before the next cold front hits. 💧 Liquid membrane & torch-on waterproofing from **R180/m²**, plus rising damp treatment and before/after roof photos. **R0 callout** in Strand, Gordon’s Bay & Somerset West!
   - **Headline:** Roof & Wall Waterproofing · Free Helderberg Assessment
   - **CTA Button:** Send WhatsApp Message

4. **04 Paving (`04-paving.png`)**
   - **Primary Text:** Sunken driveway or planning a neat new patio? 🧱 Properly compacted sub-bases, clean drainage falls and neat paving from **R280/m²** across the Helderberg Basin. Send a photo on WhatsApp for a fixed written quote (+ **10% OFF** first booking with **NGX10**).
   - **Headline:** Driveways, Patios & Paving · Written Fixed Quotes
   - **CTA Button:** Send WhatsApp Message

5. **05 Plumbing (`05-plumbing.png`)**
   - **Primary Text:** Leaking pipe, faulty geyser valve or blocked drain? 🔧 Fast local plumbing across Strand, Gordon’s Bay & Somerset West — **R850** call-out + 1st hour labour with **zero local callout surcharge**.
   - **Headline:** Local Helderberg Plumbing · R850 Call-Out + 1st Hour
   - **CTA Button:** Send WhatsApp Message

6. **06 Electrical (`06-electrical.png`)**
   - **Primary Text:** Tripping breakers, outdoor security lights or DB board upgrades? ⚡ Safe, tidy electrical work from **R950** (call-out + 1st hour) across Strand, Gordon’s Bay & Somerset West. WhatsApp a photo of the job!
   - **Headline:** Safe, Compliant Electrical Work · Helderberg Crew
   - **CTA Button:** Send WhatsApp Message

7. **07 Pool Fibre Lining (`07-pool-fibre-lining.png`)**
   - **Primary Text:** Losing water or tired of rough, stained marbelite? 🏊 Restore your pool instead of replacing it — full surface prep & durable pool fibre lining from **R450/m²**. Book a free Helderberg site assessment today!
   - **Headline:** Restore Your Pool · Fibre Lining from R450/m²
   - **CTA Button:** Send WhatsApp Message

8. **08 High-Pressure Cleaning (`08-high-pressure-cleaning.png`)**
   - **Primary Text:** Years of grime, moss and oil stains gone in one visit. 💦 Driveways, boundary walls and roofs from **R25/m²** — or book our **Full Single-Storey Exterior Wash Package for R2 200**. **10% OFF** first booking with code **NGX10**!
   - **Headline:** High-Pressure & Soft Wash from R25/m²
   - **CTA Button:** Send WhatsApp Message

9. **09 Rubble Removal (`09-rubble-removal.png`)**
   - **Primary Text:** Renovation rubble, old paving or garden refuse piling up? 🚛 **R1 800 per bakkie load** — our crew loads it, hauls it away and sweeps the area clean. WhatsApp a photo of the pile for same-day booking!
   - **Headline:** Rubble & Garden Clearance · R1 800 Loaded & Swept
   - **CTA Button:** Send WhatsApp Message

10. **10 Steelwork & Welding (`10-steelwork-welding.png`)**
    - **Primary Text:** Jammed driveway gate, rusted coastal railings or custom burglar bars? 🔥 On-site welding, gate repairs & custom steelwork from **R650/hr** across Strand, Gordon’s Bay & Somerset West.
    - **Headline:** Gates, Railings & Welding · R0 Helderberg Callout
    - **CTA Button:** Send WhatsApp Message

11. **11 Handyman Services (`11-handyman.png`)**
    - **Primary Text:** Got a nagging property to-do list? 🛠️ Doors, locks, shelving, curtain rails, fascia repairs & gutter flushes (from R650) knocked out in one visit at **R380/hr** (2-hr min). Send your snag list on WhatsApp!
    - **Headline:** Handyman Snag Lists Sorted · R380/hr (R0 Local Callout)
    - **CTA Button:** Send WhatsApp Message

12. **12 Subcontractor Work (`12-subcontractor-work.png`)**
    - **Primary Text:** Builders, developers & body corporate trustees: need a punctual, owner-supervised crew across painting, waterproofing, paving, solar washes & snagging? 🏗️ One accountable subcontractor, one clean invoice.
    - **Headline:** Multi-Trade Subcontractor Crew · Helderberg & Western Cape
    - **CTA Button:** Send WhatsApp Message
