export function normaliseZaPhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("0") && digits.length === 10) return "27" + digits.slice(1);
  if (digits.startsWith("27") && digits.length >= 11) return digits;
  return digits.length >= 9 ? digits : "";
}

/** Infers the requested NextGen Solar service from an incoming WhatsApp message. */
export function inferServiceFromMessage(text: string, hasPhoto: boolean): string {
  const t = text.trim().toLowerCase();
  if (t === "1" || /solar|panel/.test(t)) return "Solar Panel Cleaning";
  if (/waterproof|leak|damp|torch|membrane/.test(t)) return "Waterproofing";
  if (/paint/.test(t)) return "Painting";
  if (/pav|driveway|brick/.test(t)) return "Paving";
  if (t === "2") return "Painting / Waterproofing / Paving";
  if (/plumb|geyser|tap|toilet|drain|pipe/.test(t)) return "Plumbing";
  if (/electr|db board|breaker|plug|light/.test(t)) return "Electrical";
  if (/pool|fibre|marbelite/.test(t)) return "Pool Fibre Lining";
  if (/pressure|soft wash|roof wash/.test(t)) return "High-Pressure Cleaning";
  if (/rubble|refuse|dump|clear/.test(t)) return "Rubble Removal";
  if (/steel|weld|gate|railing|burglar/.test(t)) return "Steelwork & Welding";
  if (/handyman|door|lock|gutter|hinge/.test(t) || t === "3") return "Handyman Services";
  if (t === "4") return "Exterior Cleaning / Pool / Rubble";
  if (t === "5" || /body corporate|complex|trustee|scheme/.test(t)) return "Body Corporate Maintenance";
  return hasPhoto ? "WhatsApp Photo Quote" : "General Maintenance";
}

/** Generates the instant NextGen Solar auto-reply based on the training brief. */
export function buildWhatsAppAutoReply(rawText: string, hasPhoto: boolean, reference: string): string {
  const t = rawText.trim().toLowerCase();

  if (hasPhoto) {
    return [
      `Thanks for sending your photo through to *NextGen Solar*! 📸`,
      `Your quote reference is *${reference}*.`,
      ``,
      `Please reply with your *suburb* (e.g. Strand, Gordon’s Bay, Somerset West = *R0 callout*) and any panel count or rough size so our team can send your fixed written price today.`,
    ].join("\n");
  }

  if (t === "1" || t === "/solar" || /\bsolar\b/.test(t)) {
    return [
      `☀️ *NextGen Solar — Panel Cleaning Rates (excl. VAT):*`,
      `• Up to 10 panels: *R550*`,
      `• 11–20 panels: *R950*`,
      `• 21–30 panels: *R1 350*`,
      `• 31–40 panels: *R1 700* (41+ at *R50/panel*)`,
      `• 4–6 Month Plan: *15% OFF* + priority booking`,
      ``,
      `Includes warranty-safe soft wash, visual check & before/after photos (*R0 callout* in Strand, Gordon’s Bay & Somerset West).`,
      `Reply with your *panel count + suburb + a quick roof photo* to book! (Ref: ${reference})`,
    ].join("\n");
  }

  if (t === "2" || /\b(paint|waterproof|paving)\b/.test(t)) {
    return [
      `🏗️ *NextGen Solar — Coating, Waterproofing & Paving (excl. VAT):*`,
      `• Painting (2 coats): Interior *R75–R110/m²* · Exterior *R85–R130/m²*`,
      `• Waterproofing: Membrane *R180–R280/m²* · Torch-on *R260–R480/m²*`,
      `• Paving (supply + lay): from *R280/m²*`,
      `🎁 First booking? Quote *NGX10* for *10% OFF*!`,
      ``,
      `Send *1–3 photos + your suburb* and we’ll arrange your written quote or free Helderberg site walk-through. (Ref: ${reference})`,
    ].join("\n");
  }

  if (t === "3" || /\b(plumb|electr|handyman)\b/.test(t)) {
    return [
      `🔧 *NextGen Solar — Repairs & Installations (excl. VAT):*`,
      `• Plumbing (call-out + 1st hr): *R850*`,
      `• Electrical (call-out + 1st hr): *R950*`,
      `• Handyman (min 2 hrs): *R380/hr* · Gutter flush *R650*`,
      ``,
      `*R0 local callout surcharge* in Strand, Gordon’s Bay & Somerset West! Send a photo of the issue + your suburb so we can schedule a crew. (Ref: ${reference})`,
    ].join("\n");
  }

  if (t === "4" || /\b(pressure|pool|rubble)\b/.test(t)) {
    return [
      `💦 *NextGen Solar — Exterior, Pools & Clearance (excl. VAT):*`,
      `• High-Pressure / Soft Wash: from *R25/m²* (Full single-storey exterior *R2 200*)`,
      `• Pool Fibre Lining: from *R450/m²* (surface prep included)`,
      `• Rubble Removal: *R1 800* per bakkie load (loaded & swept)`,
      ``,
      `Reply with a quick photo + your suburb for a same-day price! (Ref: ${reference})`,
    ].join("\n");
  }

  if (t === "5" || t === "/complex" || /\b(body corporate|complex|trustee)\b/.test(t)) {
    return [
      `🏢 *NextGen Solar — Body Corporates & Complexes:*`,
      `One accountable contractor (one invoice) for communal solar washes, painting, waterproofing, paving & pressure cleaning across Strand, Somerset West & Gordon’s Bay.`,
      ``,
      `Reply with your *complex name + suburb* to book a *free site walk-through* and trustee-ready written quote! (Ref: ${reference})`,
    ].join("\n");
  }

  if (t === "6" || t === "/prices" || /\bprice\b/.test(t)) {
    return [
      `📋 *NextGen Solar Full Rate Card:*`,
      `Solar from *R550* · Painting from *R75/m²* · Waterproofing from *R180/m²* · Paving from *R280/m²* · Plumbing *R850* · Electrical *R950* · Pressure Wash *R25/m²* · Pool Lining *R450/m²* · Rubble *R1 800/load* · Steelwork *R650/hr* · Handyman *R380/hr*.`,
      ``,
      `Browse all tiers: https://www.nextgensolarmaintenance.co.za/price-list`,
      `Send a photo + your suburb anytime for an exact fixed quote!`,
    ].join("\n");
  }

  return [
    `Hi there 👋 Welcome to *NextGen Solar* — _One Call. All Solutions._ (Ref: ${reference})`,
    ``,
    `Reply with a number or *send a photo of the job*:`,
    `1️⃣ Solar Panel Cleaning (from R550)`,
    `2️⃣ Painting, Waterproofing or Paving`,
    `3️⃣ Plumbing, Electrical or Handyman`,
    `4️⃣ High-Pressure Wash, Pool Lining or Rubble`,
    `5️⃣ Body Corporate / Complex free walk-through`,
    `6️⃣ Full Price List`,
    ``,
    `📸 *Fastest quote:* Send 1–2 photos + your suburb (*R0 callout* in Strand, Gordon’s Bay & Somerset West).`,
  ].join("\n");
}

const SERVICE_AREAS: Array<[string, RegExp]> = [
  ["Strand", /\bstrand\b/],
  ["Gordon's Bay", /\bgordon'?s?\s*bay\b/],
  ["Somerset West", /\bsomerset\s*west\b/],
  ["Kleinmond", /\bkleinmond\b/],
  ["Grabouw", /\bgrabouw\b/],
  ["Elgin", /\belgin\b/],
  ["Bot River", /\bbot\s*river\b/],
  ["Stellenbosch", /\bstellenbosch\b/],
  ["Paarl", /\bpaarl\b/],
  ["Worcester", /\bworcester\b/],
  ["Cape Town", /\bcape\s*town\b/],
];

const UNKNOWN_SERVICES = ["General Maintenance", "WhatsApp Photo Quote"];

/** Returns the first service area named in a message, or "". */
export function detectSuburb(text: string): string {
  const t = text.toLowerCase().replace(/’/g, "'");
  return SERVICE_AREAS.find(([, pattern]) => pattern.test(t))?.[0] ?? "";
}

/** Updates an enquiry's service only while it is still unknown. */
export function refineService(current: string, text: string, hasPhoto: boolean): string {
  if (!UNKNOWN_SERVICES.includes(current)) return current;
  const next = inferServiceFromMessage(text, hasPhoto);
  return UNKNOWN_SERVICES.includes(next) ? current : next;
}

export function isMenuChoice(text: string): boolean {
  return /^([1-6]|\/solar|\/prices|\/complex)$/.test(text.trim().toLowerCase());
}

export type IntakeReplyKind = "greeting" | "menu" | "missing" | "complete";

export type IntakeState = {
  isNew: boolean;
  status: string;
  text: string;
  /** True when any message on this enquiry carried a photo. */
  hasPhoto: boolean;
  area: string;
  service: string;
  /** Automated replies already sent on this enquiry. */
  sent: string[];
  reference: string;
};

/** Decides the single automated reply (if any) for an incoming message. Each kind is sent at most once per enquiry. */
export function planIntakeReply(state: IntakeState): { kind: IntakeReplyKind; text: string } | null {
  // A status other than New means a person has taken the conversation over.
  if (state.status !== "New") return null;
  const unsent = (kind: IntakeReplyKind) => !state.sent.includes(kind);
  const missing: string[] = [];
  if (UNKNOWN_SERVICES.includes(state.service)) missing.push("*what needs doing*");
  if (!state.area) missing.push("your *suburb*");
  if (!state.hasPhoto) missing.push("*1–3 photos* of the job (only from a safe spot)");

  if (!missing.length && unsent("complete")) {
    return {
      kind: "complete",
      text: `Thank you, we have what we need to start your quote for *${state.service}* in *${state.area}*. Our team will be in touch. (Ref: ${state.reference})`,
    };
  }
  if (state.isNew) {
    return { kind: "greeting", text: buildWhatsAppAutoReply(state.text, state.hasPhoto, state.reference) };
  }
  if (isMenuChoice(state.text)) {
    return unsent("menu") ? { kind: "menu", text: buildWhatsAppAutoReply(state.text, false, state.reference) } : null;
  }
  // Only a typed message prompts the question, so a burst of photos stays quiet.
  if (missing.length && state.text.trim() && unsent("missing")) {
    return { kind: "missing", text: `Thanks! To price this we still need ${missing.join(" and ")}. (Ref: ${state.reference})` };
  }
  return null;
}
