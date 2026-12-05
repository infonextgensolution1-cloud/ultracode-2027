"use client";

import { useMemo, useState } from "react";
import { readAttributionSource } from "@/components/AttributionTracker";
import {
  calculateMultiTradeEstimate,
  type EstimatorTradeId,
} from "@/lib/estimator-pricing";
import { groupThousands } from "@/lib/solar-pricing";
import { SITE } from "@/lib/site";

const ZONES = [
  { value: "Strand", label: "Strand — R0 local callout", helderberg: true },
  { value: "Somerset West", label: "Somerset West — R0 local callout", helderberg: true },
  { value: "Gordon's Bay", label: "Gordon’s Bay — R0 local callout", helderberg: true },
  { value: "Stellenbosch / Boland", label: "Stellenbosch / Boland (+R350 travel)", helderberg: false },
  { value: "Kleinmond / Grabouw / Elgin", label: "Kleinmond / Grabouw / Elgin (+R350 travel)", helderberg: false },
  { value: "Cape Town Metro", label: "Cape Town Metro (+R350 travel)", helderberg: false },
];

export default function MultiTradeEstimator() {
  const [selected, setSelected] = useState<Partial<Record<EstimatorTradeId, boolean>>>({
    solar: true,
    pressure_wash: false,
    painting: false,
    waterproofing: false,
  });

  const [solarPanels, setSolarPanels] = useState(16);
  const [solarPlanDiscount, setSolarPlanDiscount] = useState(false);
  const [paintingSqm, setPaintingSqm] = useState(60);
  const [paintingVariant, setPaintingVariant] = useState<"interior" | "exterior">("exterior");
  const [waterproofingSqm, setWaterproofingSqm] = useState(20);
  const [waterproofingVariant, setWaterproofingVariant] = useState<"membrane" | "torch_on">("membrane");
  const [pavingSqm, setPavingSqm] = useState(25);
  const [pressureSqm, setPressureSqm] = useState(80);
  const [pressureFullHouse, setPressureFullHouse] = useState(false);
  const [poolSqm, setPoolSqm] = useState(28);
  const [rubbleLoads, setRubbleLoads] = useState(1);
  const [plumbingHours, setPlumbingHours] = useState(1);
  const [electricalHours, setElectricalHours] = useState(1);
  const [steelworkHours, setSteelworkHours] = useState(2);
  const [handymanHours, setHandymanHours] = useState(2);

  const [zone, setZone] = useState("Strand");
  const [applyFirstBookingPromo, setApplyFirstBookingPromo] = useState(false);

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const helderbergZone = ZONES.find((z) => z.value === zone)?.helderberg ?? true;

  const toggle = (id: EstimatorTradeId) => {
    setSelected((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const estimate = useMemo(
    () =>
      calculateMultiTradeEstimate({
        selected,
        solarPanels,
        solarPlanDiscount,
        paintingSqm,
        paintingVariant,
        waterproofingSqm,
        waterproofingVariant,
        pavingSqm,
        pressureSqm,
        pressureFullHouse,
        poolSqm,
        rubbleLoads,
        plumbingHours,
        electricalHours,
        steelworkHours,
        handymanHours,
        helderbergZone,
        applyFirstBookingPromo,
      }),
    [
      selected,
      solarPanels,
      solarPlanDiscount,
      paintingSqm,
      paintingVariant,
      waterproofingSqm,
      waterproofingVariant,
      pavingSqm,
      pressureSqm,
      pressureFullHouse,
      poolSqm,
      rubbleLoads,
      plumbingHours,
      electricalHours,
      steelworkHours,
      handymanHours,
      helderbergZone,
      applyFirstBookingPromo,
    ],
  );

  const rand = (n: number) => `R${groupThousands(n)}`;

  const buildEstimateMessage = () => {
    const itemLines = estimate.items
      .map((i) => `• ${i.label}: ${rand(i.amount)} (${i.detail})`)
      .join("\n");
    return [
      `Instant Multi-Trade Estimate (${zone})`,
      itemLines || "• Custom quote requested",
      estimate.promoDiscount > 0 ? `• Promo NGX10 (10% off 1st non-solar booking): -${rand(estimate.promoDiscount)}` : null,
      `• Callout: ${estimate.calloutFee === 0 ? "R0 (Helderberg Basin)" : rand(estimate.calloutFee)}`,
      `Estimated Total: ${rand(estimate.totalExclVat)} excl. VAT`,
      `Booking Split: 70% deposit (${rand(estimate.deposit70)}) · 30% on completion (${rand(estimate.balance30)})`,
    ]
      .filter(Boolean)
      .join("\n");
  };

  async function handleSendEstimate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (estimate.items.length === 0) {
      setError("Please tick at least one service on the left to calculate an estimate.");
      return;
    }
    const digits = phone.replace(/\D/g, "");
    if (!name.trim()) {
      setError("Please enter your name.");
      return;
    }
    if (digits.length < 9 || digits.length > 13) {
      setError("Please enter a valid South African phone or WhatsApp number.");
      return;
    }

    setSubmitting(true);
    const summary = buildEstimateMessage();
    const serviceLabel =
      estimate.items.length === 1 ? estimate.items[0].label.replace(/\s*\(.*\)$/, "") : "Multi-trade estimate";

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          phone: phone.trim(),
          email: email.trim(),
          service: serviceLabel,
          location: zone,
          description: summary,
          source: readAttributionSource("instant-estimator"),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; reference?: string; error?: string };
      if (!res.ok || data.ok === false) {
        setError(data.error || "Could not save estimate — please tap WhatsApp below.");
        setSubmitting(false);
        return;
      }
      const ref = data.reference || "ESTIMATE";
      setSubmittedRef(ref);
      const waText = `Hi NextGen Solar, please confirm a written quote for my online estimate (Ref: ${ref}):\n\n${summary}`;
      window.open(`https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(waText)}`, "_blank", "noopener,noreferrer");
    } catch {
      const waText = `Hi NextGen Solar, please confirm a written quote for my online estimate:\n\n${summary}`;
      window.open(`https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(waText)}`, "_blank", "noopener,noreferrer");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1.12fr_0.88fr]">
      {/* Left column: Multi-trade selectors & quantity controls */}
      <div className="rounded-card border border-darkgrey bg-cardgrey p-5 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-darkgrey pb-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-orange">Step 01 · Select trades &amp; sizes</p>
            <h2 className="mt-1 font-heading text-xl font-bold text-paper sm:text-2xl">
              Build a single or multi-trade bundle
            </h2>
          </div>
          <div className="w-full sm:w-auto">
            <label htmlFor="est-zone" className="sr-only">
              Property area
            </label>
            <select
              id="est-zone"
              value={zone}
              onChange={(e) => setZone(e.target.value)}
              className="field py-2 text-xs font-semibold"
            >
              {ZONES.map((z) => (
                <option key={z.value} value={z.value}>
                  {z.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-4 space-y-3">
          {/* 1. Solar */}
          <TradeCard
            checked={Boolean(selected.solar)}
            onToggle={() => toggle("solar")}
            title="Solar Panel Cleaning"
            rateBadge="from R550"
          >
            <div className="grid gap-3 sm:grid-cols-2 sm:items-center">
              <div>
                <label htmlFor="est-solar-panels" className="block text-xs text-mist">
                  Number of panels
                </label>
                <input
                  id="est-solar-panels"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={300}
                  value={solarPanels}
                  onChange={(e) => setSolarPanels(Math.min(300, Math.max(1, Number(e.target.value) || 1)))}
                  className="field mt-1 py-2 text-sm"
                />
              </div>
              <label className="flex cursor-pointer items-center gap-2 pt-2 text-xs text-paper sm:pt-5">
                <input
                  type="checkbox"
                  checked={solarPlanDiscount}
                  onChange={(e) => setSolarPlanDiscount(e.target.checked)}
                  className="h-4 w-4 accent-[#FF5514]"
                />
                <span>4–6 month coastal plan (15% OFF)</span>
              </label>
            </div>
          </TradeCard>

          {/* 2. Painting */}
          <TradeCard
            checked={Boolean(selected.painting)}
            onToggle={() => toggle("painting")}
            title="Painting (2 Coats)"
            rateBadge="from R75/m²"
          >
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="est-paint-sqm" className="block text-xs text-mist">
                  Wall / ceiling area (m²)
                </label>
                <input
                  id="est-paint-sqm"
                  type="number"
                  inputMode="numeric"
                  min={5}
                  max={1000}
                  value={paintingSqm}
                  onChange={(e) => setPaintingSqm(Math.min(1000, Math.max(5, Number(e.target.value) || 5)))}
                  className="field mt-1 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="est-paint-type" className="block text-xs text-mist">
                  Surface
                </label>
                <select
                  id="est-paint-type"
                  value={paintingVariant}
                  onChange={(e) => setPaintingVariant(e.target.value as "interior" | "exterior")}
                  className="field mt-1 py-2 text-sm"
                >
                  <option value="interior">Interior (from R75/m²)</option>
                  <option value="exterior">Exterior UV (from R85/m²)</option>
                </select>
              </div>
            </div>
          </TradeCard>

          {/* 3. Waterproofing */}
          <TradeCard
            checked={Boolean(selected.waterproofing)}
            onToggle={() => toggle("waterproofing")}
            title="Roof & Parapet Waterproofing"
            rateBadge="from R180/m²"
          >
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="est-wp-sqm" className="block text-xs text-mist">
                  Area to waterproof (m²)
                </label>
                <input
                  id="est-wp-sqm"
                  type="number"
                  inputMode="numeric"
                  min={2}
                  max={500}
                  value={waterproofingSqm}
                  onChange={(e) => setWaterproofingSqm(Math.min(500, Math.max(2, Number(e.target.value) || 2)))}
                  className="field mt-1 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="est-wp-type" className="block text-xs text-mist">
                  System
                </label>
                <select
                  id="est-wp-type"
                  value={waterproofingVariant}
                  onChange={(e) => setWaterproofingVariant(e.target.value as "membrane" | "torch_on")}
                  className="field mt-1 py-2 text-sm"
                >
                  <option value="membrane">Acrylic + membrane (R180/m²)</option>
                  <option value="torch_on">Torch-on bitumen (R260/m²)</option>
                </select>
              </div>
            </div>
          </TradeCard>

          {/* 4. Paving */}
          <TradeCard
            checked={Boolean(selected.paving)}
            onToggle={() => toggle("paving")}
            title="Paving (Supply & Lay)"
            rateBadge="from R280/m²"
          >
            <div className="max-w-xs">
              <label htmlFor="est-paving-sqm" className="block text-xs text-mist">
                Paving area (m²)
              </label>
              <input
                id="est-paving-sqm"
                type="number"
                inputMode="numeric"
                min={4}
                max={500}
                value={pavingSqm}
                onChange={(e) => setPavingSqm(Math.min(500, Math.max(4, Number(e.target.value) || 4)))}
                className="field mt-1 py-2 text-sm"
              />
            </div>
          </TradeCard>

          {/* 5. High-Pressure / Soft Wash */}
          <TradeCard
            checked={Boolean(selected.pressure_wash)}
            onToggle={() => toggle("pressure_wash")}
            title="High-Pressure / Soft Wash"
            rateBadge="R25/m² or R2 200"
          >
            <div className="grid gap-3 sm:grid-cols-2 sm:items-center">
              <div>
                <label htmlFor="est-pressure-sqm" className="block text-xs text-mist">
                  Driveway / roof / patio area (m²)
                </label>
                <input
                  id="est-pressure-sqm"
                  type="number"
                  inputMode="numeric"
                  disabled={pressureFullHouse}
                  min={20}
                  max={800}
                  value={pressureSqm}
                  onChange={(e) => setPressureSqm(Math.min(800, Math.max(20, Number(e.target.value) || 20)))}
                  className="field mt-1 py-2 text-sm disabled:opacity-50"
                />
              </div>
              <label className="flex cursor-pointer items-center gap-2 pt-2 text-xs text-paper sm:pt-5">
                <input
                  type="checkbox"
                  checked={pressureFullHouse}
                  onChange={(e) => setPressureFullHouse(e.target.checked)}
                  className="h-4 w-4 accent-[#FF5514]"
                />
                <span>Full single-storey exterior (R2 200)</span>
              </label>
            </div>
          </TradeCard>

          {/* 6. Pool Fibre Lining */}
          <TradeCard
            checked={Boolean(selected.pool_lining)}
            onToggle={() => toggle("pool_lining")}
            title="Pool Fibre Lining"
            rateBadge="from R450/m²"
          >
            <div className="max-w-xs">
              <label htmlFor="est-pool-sqm" className="block text-xs text-mist">
                Pool shell surface area (m²)
              </label>
              <input
                id="est-pool-sqm"
                type="number"
                inputMode="numeric"
                min={10}
                max={200}
                value={poolSqm}
                onChange={(e) => setPoolSqm(Math.min(200, Math.max(10, Number(e.target.value) || 10)))}
                className="field mt-1 py-2 text-sm"
              />
            </div>
          </TradeCard>

          {/* 7. Rubble Removal */}
          <TradeCard
            checked={Boolean(selected.rubble)}
            onToggle={() => toggle("rubble")}
            title="Rubble & Garden Refuse Removal"
            rateBadge="R1 800 / load"
          >
            <div className="max-w-xs">
              <label htmlFor="est-rubble-loads" className="block text-xs text-mist">
                Bakkie loads (loaded &amp; swept)
              </label>
              <input
                id="est-rubble-loads"
                type="number"
                inputMode="numeric"
                min={1}
                max={15}
                value={rubbleLoads}
                onChange={(e) => setRubbleLoads(Math.min(15, Math.max(1, Number(e.target.value) || 1)))}
                className="field mt-1 py-2 text-sm"
              />
            </div>
          </TradeCard>

          {/* 8–11. Hourly & Callout Trades */}
          <div className="grid gap-3 sm:grid-cols-2">
            <TradeCard
              checked={Boolean(selected.plumbing)}
              onToggle={() => toggle("plumbing")}
              title="Plumbing"
              rateBadge="R850 1st hr"
            >
              <label htmlFor="est-plumb-hrs" className="block text-xs text-mist">
                Estimated hours
              </label>
              <input
                id="est-plumb-hrs"
                type="number"
                inputMode="numeric"
                min={1}
                max={16}
                value={plumbingHours}
                onChange={(e) => setPlumbingHours(Math.min(16, Math.max(1, Number(e.target.value) || 1)))}
                className="field mt-1 py-2 text-sm"
              />
            </TradeCard>

            <TradeCard
              checked={Boolean(selected.electrical)}
              onToggle={() => toggle("electrical")}
              title="Electrical"
              rateBadge="R950 1st hr"
            >
              <label htmlFor="est-elec-hrs" className="block text-xs text-mist">
                Estimated hours
              </label>
              <input
                id="est-elec-hrs"
                type="number"
                inputMode="numeric"
                min={1}
                max={16}
                value={electricalHours}
                onChange={(e) => setElectricalHours(Math.min(16, Math.max(1, Number(e.target.value) || 1)))}
                className="field mt-1 py-2 text-sm"
              />
            </TradeCard>

            <TradeCard
              checked={Boolean(selected.steelwork)}
              onToggle={() => toggle("steelwork")}
              title="Steelwork & Welding"
              rateBadge="R650/hr"
            >
              <label htmlFor="est-steel-hrs" className="block text-xs text-mist">
                Hours (min 2)
              </label>
              <input
                id="est-steel-hrs"
                type="number"
                inputMode="numeric"
                min={2}
                max={24}
                value={steelworkHours}
                onChange={(e) => setSteelworkHours(Math.min(24, Math.max(2, Number(e.target.value) || 2)))}
                className="field mt-1 py-2 text-sm"
              />
            </TradeCard>

            <TradeCard
              checked={Boolean(selected.handyman)}
              onToggle={() => toggle("handyman")}
              title="Handyman"
              rateBadge="R380/hr"
            >
              <label htmlFor="est-handy-hrs" className="block text-xs text-mist">
                Hours (min 2)
              </label>
              <input
                id="est-handy-hrs"
                type="number"
                inputMode="numeric"
                min={2}
                max={24}
                value={handymanHours}
                onChange={(e) => setHandymanHours(Math.min(24, Math.max(2, Number(e.target.value) || 2)))}
                className="field mt-1 py-2 text-sm"
              />
            </TradeCard>
          </div>
        </div>

        <div className="mt-5 rounded-card border border-darkgrey bg-jet/70 p-3.5">
          <label className="flex cursor-pointer items-center gap-3 text-xs text-paper">
            <input
              type="checkbox"
              checked={applyFirstBookingPromo}
              onChange={(e) => setApplyFirstBookingPromo(e.target.checked)}
              className="h-4 w-4 accent-[#FF5514]"
            />
            <span>
              First NextGen Solar booking? Apply <strong className="text-orange">NGX10 (10% OFF)</strong> on non-solar
              maintenance trades
            </span>
          </label>
        </div>
      </div>

      {/* Right column: Sticky live Rand breakdown + WhatsApp / CRM capture */}
      <div className="lg:sticky lg:top-24 lg:self-start">
        <div className="panel p-5 sm:p-7 shadow-2xl" aria-live="polite">
          <div className="flex items-center justify-between gap-3 border-b border-darkgrey pb-4">
            <div>
              <p className="kicker">Instant Rand Estimate</p>
              <p className="text-xs text-mist">Starting rates excl. VAT · {zone}</p>
            </div>
            <span className="rounded-full border border-orange/40 bg-orange/15 px-3 py-1 text-[11px] font-bold text-orange">
              {helderbergZone ? "R0 CALLOUT" : "+R350 TRAVEL"}
            </span>
          </div>

          <div className="mt-4 space-y-3">
            {estimate.items.length === 0 ? (
              <p className="py-6 text-sm text-mist">
                Tick one or more trades on the left to see your itemised Rand estimate.
              </p>
            ) : (
              estimate.items.map((item) => (
                <div key={item.id} className="flex items-start justify-between gap-4 border-b border-darkgrey/60 pb-2.5">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-paper">{item.label}</p>
                    <p className="text-xs text-mist">{item.detail}</p>
                  </div>
                  <span className="shrink-0 font-heading text-sm font-bold text-paper">{rand(item.amount)}</span>
                </div>
              ))
            )}

            {estimate.promoDiscount > 0 && (
              <div className="flex items-center justify-between text-xs font-semibold text-[#B7FF00]">
                <span>First-booking promo (NGX10 · 10% off)</span>
                <span>-{rand(estimate.promoDiscount)}</span>
              </div>
            )}

            <div className="flex items-center justify-between text-xs text-mist">
              <span>Callout / travel ({zone})</span>
              <span className="font-semibold text-paper">
                {estimate.calloutFee === 0 ? "R0 (Helderberg)" : rand(estimate.calloutFee)}
              </span>
            </div>
          </div>

          <div className="mt-4 rounded-card border border-orange/35 bg-jet p-4">
            <div className="flex items-baseline justify-between gap-4">
              <span className="text-xs font-bold uppercase tracking-[0.14em] text-mist">Estimated Total (excl. VAT)</span>
              <span className="font-heading text-2xl font-bold text-paper sm:text-3xl">
                {rand(estimate.totalExclVat)}
              </span>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2 border-t border-darkgrey pt-3 text-xs">
              <div>
                <span className="block text-mist">70% booking deposit</span>
                <strong className="font-heading text-sm text-orange">{rand(estimate.deposit70)}</strong>
              </div>
              <div className="text-right">
                <span className="block text-mist">30% on completion</span>
                <strong className="font-heading text-sm text-paper">{rand(estimate.balance30)}</strong>
              </div>
            </div>
          </div>

          <form onSubmit={handleSendEstimate} className="mt-5 space-y-3 border-t border-darkgrey pt-5">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-orange">
              Step 02 · Lock a firm written quote on WhatsApp
            </p>
            <div className="grid gap-2.5 sm:grid-cols-2">
              <input
                type="text"
                required
                placeholder="Your name"
                aria-label="Your name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="field py-2.5 text-sm"
              />
              <input
                type="tel"
                required
                placeholder="WhatsApp / phone"
                aria-label="WhatsApp or phone number"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="field py-2.5 text-sm"
              />
            </div>
            <input
              type="email"
              placeholder="Email for PDF quote (optional)"
              aria-label="Email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="field py-2.5 text-sm"
            />

            {error && <p className="text-xs font-semibold text-orange">{error}</p>}
            {submittedRef && (
              <p className="text-xs font-semibold text-[#B7FF00]">
                Estimate saved (Ref: {submittedRef}). Send a quick photo in WhatsApp so we can confirm your exact fixed price!
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="btn-quote w-full justify-center py-3.5 text-sm disabled:opacity-60"
            >
              {submitting ? "Saving estimate..." : "Send Itemised Estimate to WhatsApp ↗"}
            </button>
            <p className="text-[11px] leading-relaxed text-mist">
              Guide estimate using published NextGen Solar starting rates. Final written quote follows roof/site access check or 1–2 WhatsApp photos.
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}

function TradeCard({
  checked,
  onToggle,
  title,
  rateBadge,
  children,
}: {
  checked: boolean;
  onToggle: () => void;
  title: string;
  rateBadge: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={`rounded-card border p-3.5 transition ${
        checked ? "border-orange bg-jet" : "border-darkgrey bg-jet/40 hover:border-mist/40"
      }`}
    >
      <label className="flex cursor-pointer items-center justify-between gap-3">
        <span className="flex items-center gap-2.5">
          <input
            type="checkbox"
            checked={checked}
            onChange={onToggle}
            className="h-4 w-4 shrink-0 accent-[#FF5514]"
          />
          <span className="font-heading text-sm font-semibold text-paper">{title}</span>
        </span>
        <span className="shrink-0 rounded bg-cardgrey px-2 py-0.5 font-mono text-[11px] text-orange">
          {rateBadge}
        </span>
      </label>
      {checked && <div className="mt-3 border-t border-darkgrey/80 pt-3">{children}</div>}
    </div>
  );
}
