"use client";

import { useMemo, useState } from "react";
import { readAttributionSource } from "@/components/AttributionTracker";
import { groupThousands, solarCleanFromPrice } from "@/lib/solar-pricing";
import { SITE } from "@/lib/site";

type TradeKey =
  | "roof_waterproofing"
  | "solar_cleaning"
  | "pressure_wash"
  | "exterior_painting"
  | "paving_repairs"
  | "reactive_retainer";

const TRADE_OPTIONS: {
  key: TradeKey;
  label: string;
  quarter: "Q1" | "Q2" | "Q3" | "Q4";
  season: string;
  summary: string;
}[] = [
  {
    key: "roof_waterproofing",
    label: "Pre-winter roof, parapet & gutter waterproofing",
    quarter: "Q1",
    season: "Feb – Apr (Before Cape winter rain)",
    summary: "Parapet & flashing membrane service, full gutter/downpipe flush and storm-water check.",
  },
  {
    key: "reactive_retainer",
    label: "Communal plumbing, electrical & gate steelwork checks",
    quarter: "Q2",
    season: "May – Jul (Mid-winter reliability)",
    summary: "Communal lighting/DB check, stopcock & drain inspection, gate track & hinge welding.",
  },
  {
    key: "solar_cleaning",
    label: "Communal solar soft-wash (coastal 4-month cycle)",
    quarter: "Q3",
    season: "Aug – Oct (+ Jan & May washes)",
    summary: "3x annual warranty-safe soft washes with 15% plan discount and before/after trustee photos.",
  },
  {
    key: "pressure_wash",
    label: "Entrance, walkways, parking & bin-bay pressure wash",
    quarter: "Q3",
    season: "Aug – Oct (Post-winter moss & algae removal)",
    summary: "High-pressure cleaning of communal paving, kerbs, entrance walls and refuse bays.",
  },
  {
    key: "exterior_painting",
    label: "Boundary wall & communal façade painting phase",
    quarter: "Q4",
    season: "Nov – Jan (Dry summer curing window)",
    summary: "Crack bridging, primer and 2-coat UV-resistant exterior acrylic on scheduled zone.",
  },
  {
    key: "paving_repairs",
    label: "Driveway & visitor bay paving re-levelling",
    quarter: "Q4",
    season: "Nov – Jan (Summer civil upkeep)",
    summary: "Lift sunken or root-damaged sections, re-compact bedding sand and sweep jointing.",
  },
];

const SUBURBS = [
  { value: "Strand", label: "Strand (R0 local callout)", helderberg: true },
  { value: "Somerset West", label: "Somerset West (R0 local callout)", helderberg: true },
  { value: "Gordon's Bay", label: "Gordon’s Bay (R0 local callout)", helderberg: true },
  { value: "Stellenbosch / Boland", label: "Stellenbosch / Boland", helderberg: false },
  { value: "Kleinmond / Grabouw / Elgin", label: "Kleinmond / Grabouw / Elgin", helderberg: false },
];

export default function BodyCorporateAuditTool() {
  const [schemeName, setSchemeName] = useState("");
  const [suburb, setSuburb] = useState("Somerset West");
  const [units, setUnits] = useState(24);
  const [solarPanels, setSolarPanels] = useState(20);
  const [selected, setSelected] = useState<Record<TradeKey, boolean>>({
    roof_waterproofing: true,
    solar_cleaning: true,
    pressure_wash: true,
    exterior_painting: true,
    paving_repairs: false,
    reactive_retainer: true,
  });

  const [contactName, setContactName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const toggleTrade = (key: TradeKey) => {
    setSelected((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const plan = useMemo(() => {
    const safeUnits = Math.min(300, Math.max(2, units || 2));
    const safePanels = Math.min(400, Math.max(0, solarPanels || 0));
    const isHelderberg = SUBURBS.find((s) => s.value === suburb)?.helderberg ?? true;

    const lines: {
      key: TradeKey;
      quarter: string;
      season: string;
      title: string;
      summary: string;
      annualZar: number;
      basis: string;
    }[] = [];

    if (selected.roof_waterproofing) {
      const waterproofArea = Math.max(18, Math.round(safeUnits * 1.6));
      const gutterBlocks = Math.max(1, Math.ceil(safeUnits / 8));
      const cost = waterproofArea * 180 + gutterBlocks * 650;
      lines.push({
        key: "roof_waterproofing",
        quarter: "Q1",
        season: "Feb – Apr",
        title: "Pre-Winter Roof, Parapet & Gutter Service",
        summary: "Membrane touch-ups on parapets/flashings + full gutter & downpipe flush before winter rain.",
        annualZar: cost,
        basis: `~${waterproofArea}m² membrane @ R180/m² + ${gutterBlocks} block gutter flush`,
      });
    }

    if (selected.reactive_retainer) {
      const visits = safeUnits > 30 ? 4 : 2;
      const cost = visits * (850 + 950);
      lines.push({
        key: "reactive_retainer",
        quarter: "Q2",
        season: "May – Jul",
        title: "Communal Plumbing, Electrical & Gate Inspection",
        summary: "Scheduled communal DB/lighting check, stopcocks, drains & entrance gate hardware service.",
        annualZar: cost,
        basis: `${visits}x multi-trade inspection callouts (plumbing + electrical)`,
      });
    }

    if (selected.solar_cleaning && safePanels > 0) {
      const singleClean = solarCleanFromPrice(safePanels);
      const annualPlan = Math.round(singleClean * 3 * 0.85);
      lines.push({
        key: "solar_cleaning",
        quarter: "Q3",
        season: "Sep · Jan · May",
        title: `Communal Solar Soft-Wash (${safePanels} panels × 3/yr)`,
        summary: "De-ionised soft wash with 15% contract saving and trustee photo log.",
        annualZar: annualPlan,
        basis: `3 cleans/yr @ R${groupThousands(singleClean)} less 15% contract discount`,
      });
    }

    if (selected.pressure_wash) {
      const commonSqm = Math.max(120, safeUnits * 14);
      const cost = commonSqm * 25;
      lines.push({
        key: "pressure_wash",
        quarter: "Q3",
        season: "Aug – Oct",
        title: "Communal Paving, Entrance & Bin-Bay Pressure Wash",
        summary: "Post-winter moss, oil and salt removal across shared driveways and walkways.",
        annualZar: cost,
        basis: `~${commonSqm}m² communal hardscape @ R25/m²`,
      });
    }

    if (selected.exterior_painting) {
      const paintSqm = Math.max(80, safeUnits * 8);
      const cost = paintSqm * 85;
      lines.push({
        key: "exterior_painting",
        quarter: "Q4",
        season: "Nov – Jan",
        title: "Phased Boundary Wall & Façade Painting",
        summary: "Annual zoned repaint (prep + 2 coats exterior acrylic) to avoid special levies.",
        annualZar: cost,
        basis: `~${paintSqm}m² annual phase @ R85/m²`,
      });
    }

    if (selected.paving_repairs) {
      const repairSqm = Math.max(10, Math.round(safeUnits * 0.6));
      const cost = repairSqm * 280;
      lines.push({
        key: "paving_repairs",
        quarter: "Q4",
        season: "Nov – Jan",
        title: "Visitor Bay & Driveway Paving Repairs",
        summary: "Lift, re-bed and compact root-lifted or sunken communal paving sections.",
        annualZar: cost,
        basis: `~${repairSqm}m² allowance @ R280/m²`,
      });
    }

    const travelAllowance = isHelderberg || lines.length === 0 ? 0 : lines.length * 350;
    const annualTotal = lines.reduce((sum, item) => sum + item.annualZar, 0) + travelAllowance;
    const perUnitPerMonth = safeUnits > 0 ? Math.round(annualTotal / safeUnits / 12) : 0;

    return {
      safeUnits,
      safePanels,
      isHelderberg,
      lines,
      travelAllowance,
      annualTotal,
      perUnitPerMonth,
    };
  }, [units, solarPanels, suburb, selected]);

  const rand = (n: number) => `R${groupThousands(n)}`;

  const buildSummaryText = () => {
    const scheme = schemeName.trim() || "Body Corporate / Sectional Title Scheme";
    const scheduleLines = plan.lines
      .map((l) => `• ${l.quarter} (${l.season}): ${l.title} — est. ${rand(l.annualZar)}/yr (${l.basis})`)
      .join("\n");
    return [
      `Complex Audit & 4-Quarter Schedule Request`,
      `Scheme: ${scheme} (${plan.safeUnits} units, ${suburb})`,
      plan.safePanels > 0 && selected.solar_cleaning ? `Communal Solar: ${plan.safePanels} panels` : null,
      `Selected Schedule:`,
      scheduleLines || "• Custom site walk-through requested",
      `Indicative Annual Reserve: ${rand(plan.annualTotal)} excl. VAT (~${rand(plan.perUnitPerMonth)}/unit/month)`,
      plan.isHelderberg ? `Callout: R0 Helderberg free site assessment` : `Travel allowance included: ${rand(plan.travelAllowance)}`,
    ]
      .filter(Boolean)
      .join("\n");
  };

  async function handleRequestWalkthrough(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const digits = phone.replace(/\D/g, "");
    if (!contactName.trim()) {
      setError("Please enter your name or trustee/managing agent role.");
      return;
    }
    if (digits.length < 9 || digits.length > 13) {
      setError("Please enter a valid South African phone or WhatsApp number.");
      return;
    }

    setSubmitting(true);
    const summary = buildSummaryText();
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: schemeName.trim() ? `${contactName.trim()} (${schemeName.trim()})` : contactName.trim(),
          phone: phone.trim(),
          email: email.trim(),
          service: "Body corporate maintenance",
          location: suburb,
          description: summary,
          source: readAttributionSource("body-corporate-audit"),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; reference?: string; error?: string };
      if (!res.ok || data.ok === false) {
        setError(data.error || "Could not save audit request. Please send via WhatsApp below.");
        setSubmitting(false);
        return;
      }
      const ref = data.reference || "SUBMITTED";
      setSubmittedRef(ref);
      const waMsg = `Hi NextGen Solar, please book a free Body Corporate site walk-through (Ref: ${ref}).\n\n${summary}`;
      window.open(`https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(waMsg)}`, "_blank", "noopener,noreferrer");
    } catch {
      setError("Network issue — opening WhatsApp directly with your schedule.");
      const waMsg = `Hi NextGen Solar, please book a free Body Corporate site walk-through.\n\n${summary}`;
      window.open(`https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(waMsg)}`, "_blank", "noopener,noreferrer");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section
      id="complex-audit-generator"
      aria-labelledby="audit-generator-heading"
      className="scroll-mt-24 border-b border-[#d0cfca] bg-[#f2f1ed] px-5 py-12 sm:px-9 sm:py-16 lg:px-12 print:bg-white"
    >
      <div className="max-w-3xl">
        <p className="flex items-center gap-3 text-[10px] font-black uppercase tracking-[.18em] text-[#ff4b1b]">
          <span className="h-1.5 w-8 bg-[#ff4b1b]" />
          Interactive Trustee Tool · Instant 10-Year / 4-Quarter Planner
        </p>
        <h2
          id="audit-generator-heading"
          className="mt-4 text-3xl font-black uppercase leading-[.92] tracking-[-.05em] text-[#101112] sm:text-5xl"
        >
          Free complex maintenance audit &amp;{" "}
          <span className="text-[#ff4b1b]">4-quarter schedule generator.</span>
        </h2>
        <p className="mt-4 text-sm leading-relaxed text-[#4f504e] sm:text-base">
          Size an indicative annual maintenance budget in Rand for your trustees or AGM pack, print the seasonal
          schedule, and book a free Helderberg site walk-through so NextGen Solar can confirm exact measurements.
        </p>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_1.08fr]">
        {/* Left column: Scheme configuration */}
        <div className="border border-[#292929] bg-white p-5 sm:p-7 print:hidden">
          <p className="text-[10px] font-black uppercase tracking-[.16em] text-[#555653]">
            Step 01 · Property profile &amp; communal trades
          </p>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="bc-scheme" className="block text-xs font-bold uppercase tracking-[.08em] text-[#101112]">
                Complex / Body corporate name
              </label>
              <input
                id="bc-scheme"
                type="text"
                placeholder="e.g. False Bay Terraces SS142"
                value={schemeName}
                onChange={(e) => setSchemeName(e.target.value)}
                className="mt-1.5 w-full px-3.5 py-2.5 text-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="bc-suburb" className="block text-xs font-bold uppercase tracking-[.08em] text-[#101112]">
                Area / Zone
              </label>
              <select
                id="bc-suburb"
                value={suburb}
                onChange={(e) => setSuburb(e.target.value)}
                className="mt-1.5 w-full px-3.5 py-2.5 text-sm"
              >
                {SUBURBS.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="bc-units" className="block text-xs font-bold uppercase tracking-[.08em] text-[#101112]">
                Number of units
              </label>
              <input
                id="bc-units"
                type="number"
                inputMode="numeric"
                min={2}
                max={300}
                value={units}
                onChange={(e) => setUnits(Math.min(300, Math.max(2, Number(e.target.value) || 2)))}
                className="mt-1.5 w-full px-3.5 py-2.5 text-sm font-bold"
              />
            </div>

            <div>
              <label htmlFor="bc-panels" className="block text-xs font-bold uppercase tracking-[.08em] text-[#101112]">
                Communal solar panels
              </label>
              <input
                id="bc-panels"
                type="number"
                inputMode="numeric"
                min={0}
                max={400}
                value={solarPanels}
                onChange={(e) => setSolarPanels(Math.min(400, Math.max(0, Number(e.target.value) || 0)))}
                className="mt-1.5 w-full px-3.5 py-2.5 text-sm font-bold"
              />
            </div>
          </div>

          <fieldset className="mt-6">
            <legend className="text-xs font-bold uppercase tracking-[.08em] text-[#101112]">
              Communal scopes to include in annual plan
            </legend>
            <div className="mt-2.5 space-y-2">
              {TRADE_OPTIONS.map((opt) => {
                const checked = selected[opt.key];
                return (
                  <label
                    key={opt.key}
                    className={`flex cursor-pointer items-start gap-3 border p-3 transition ${
                      checked
                        ? "border-[#101112] bg-[#f7f7f5]"
                        : "border-[#deddd8] bg-white opacity-75 hover:opacity-100"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleTrade(opt.key)}
                      className="mt-1 h-4 w-4 shrink-0 accent-[#ff4b1b]"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center justify-between gap-2 text-xs font-black uppercase tracking-[.03em] text-[#101112]">
                        <span>{opt.label}</span>
                        <span className="bg-[#080909] px-2 py-0.5 font-mono text-[10px] text-[#B7FF00]">
                          {opt.quarter}
                        </span>
                      </span>
                      <span className="mt-1 block text-xs leading-relaxed text-[#555653]">{opt.summary}</span>
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>
        </div>

        {/* Right column: Live 4-Quarter Trustee Schedule + Lead Capture */}
        <div className="flex flex-col justify-between border border-[#292929] bg-[#080909] p-5 text-white sm:p-7 print:border-black print:bg-white print:text-black">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/15 pb-4 print:border-black/20">
              <div>
                <p className="text-[10px] font-black uppercase tracking-[.18em] text-[#ff653b]">
                  Trustee Schedule Preview · {schemeName.trim() || `${plan.safeUnits}-Unit Complex`}
                </p>
                <p className="mt-1 text-xs text-white/70 print:text-black/70">
                  {suburb} · {plan.isHelderberg ? "R0 Helderberg callout" : "Extended Western Cape zone"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => window.print()}
                className="border border-white/35 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[.12em] text-white transition hover:border-[#ff4b1b] hover:text-[#ff4b1b] print:hidden"
              >
                Print trustee PDF ↗
              </button>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 border-b border-white/15 pb-5 print:border-black/20">
              <div className="bg-white/5 p-3.5 print:border print:border-black/20">
                <p className="text-[10px] font-bold uppercase tracking-[.12em] text-white/60 print:text-black/60">
                  Indicative annual reserve
                </p>
                <p className="mt-1 text-2xl font-black tracking-tight text-white sm:text-3xl print:text-black">
                  {rand(plan.annualTotal)}
                </p>
                <p className="mt-0.5 text-[11px] text-white/55 print:text-black/60">excl. VAT · itemised below</p>
              </div>
              <div className="bg-white/5 p-3.5 print:border print:border-black/20">
                <p className="text-[10px] font-bold uppercase tracking-[.12em] text-white/60 print:text-black/60">
                  Per unit / month guide
                </p>
                <p className="mt-1 text-2xl font-black tracking-tight text-[#B7FF00] sm:text-3xl print:text-black">
                  ≈ {rand(plan.perUnitPerMonth)}
                </p>
                <p className="mt-0.5 text-[11px] text-white/55 print:text-black/60">
                  across {plan.safeUnits} units · 12 months
                </p>
              </div>
            </div>

            <div className="mt-4 space-y-2.5" aria-live="polite">
              {plan.lines.length === 0 ? (
                <p className="py-6 text-sm text-white/70">
                  Select at least one communal trade on the left to build your 4-quarter schedule.
                </p>
              ) : (
                plan.lines.map((line) => (
                  <div
                    key={line.key}
                    className="border border-white/15 bg-white/[0.03] p-3.5 print:border-black/20"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <span className="inline-block bg-[#ff4b1b] px-2 py-0.5 text-[10px] font-black uppercase tracking-[.08em] text-black">
                          {line.quarter} · {line.season}
                        </span>
                        <h3 className="mt-1.5 text-xs font-black uppercase tracking-[.02em] sm:text-sm">
                          {line.title}
                        </h3>
                      </div>
                      <span className="shrink-0 font-mono text-sm font-bold text-white print:text-black">
                        {rand(line.annualZar)}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-white/65 print:text-black/70">{line.basis}</p>
                  </div>
                ))
              )}
              {plan.travelAllowance > 0 && (
                <div className="flex items-center justify-between border border-white/15 px-3.5 py-2.5 text-xs text-white/75">
                  <span>Extended Western Cape travel allowance ({plan.lines.length} scheduled visits)</span>
                  <span className="font-mono font-bold">{rand(plan.travelAllowance)}</span>
                </div>
              )}
            </div>
          </div>

          {/* Lead capture form */}
          <form onSubmit={handleRequestWalkthrough} className="mt-6 border-t border-white/15 pt-5 print:hidden">
            <p className="text-[10px] font-black uppercase tracking-[.16em] text-[#ff653b]">
              Step 02 · Book free site walk-through &amp; written trustee quote
            </p>
            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              <input
                type="text"
                required
                placeholder="Your name / role"
                aria-label="Your name or trustee role"
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
                className="border border-white/25 bg-white/10 px-3 py-2.5 text-xs text-white placeholder:text-white/50 focus:border-[#ff4b1b] focus:outline-none"
              />
              <input
                type="tel"
                required
                placeholder="WhatsApp / phone"
                aria-label="WhatsApp or phone number"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="border border-white/25 bg-white/10 px-3 py-2.5 text-xs text-white placeholder:text-white/50 focus:border-[#ff4b1b] focus:outline-none"
              />
              <input
                type="email"
                placeholder="Managing agent email (optional)"
                aria-label="Managing agent or trustee email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="border border-white/25 bg-white/10 px-3 py-2.5 text-xs text-white placeholder:text-white/50 focus:border-[#ff4b1b] focus:outline-none"
              />
            </div>

            {error && <p className="mt-2 text-xs font-semibold text-[#ff704d]">{error}</p>}
            {submittedRef && (
              <p className="mt-2 text-xs font-semibold text-[#B7FF00]">
                Saved to NextGen Solar CRM (Ref: {submittedRef}). Your schedule has also opened in WhatsApp.
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="mt-3 flex min-h-12 w-full items-center justify-between gap-4 bg-[#ff4b1b] px-5 py-3.5 text-xs font-black uppercase tracking-[.08em] text-black transition hover:bg-white disabled:opacity-60"
            >
              <span>
                {submitting
                  ? "Saving schedule..."
                  : "Send 4-quarter schedule to WhatsApp & book free assessment"}
              </span>
              <span aria-hidden="true">↗</span>
            </button>
            <p className="mt-2 text-[11px] text-white/55">
              Indicative budget based on published NextGen Solar starting rates. Final written quote follows a free on-site complex walk-through.
            </p>
          </form>
        </div>
      </div>
    </section>
  );
}
