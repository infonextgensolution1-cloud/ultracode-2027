function solarBasePrice(panels: number): number {
  if (panels <= 10) return 550;
  if (panels <= 20) return 950;
  if (panels <= 30) return 1350;
  if (panels <= 40) return 1700;
  return panels * 50;
}

export type EstimatorTradeId =
  | "solar"
  | "painting"
  | "waterproofing"
  | "paving"
  | "pressure_wash"
  | "pool_lining"
  | "rubble"
  | "plumbing"
  | "electrical"
  | "steelwork"
  | "handyman";

export interface EstimatorInput {
  selected: Partial<Record<EstimatorTradeId, boolean>>;
  solarPanels: number;
  solarPlanDiscount: boolean;
  paintingSqm: number;
  paintingVariant: "interior" | "exterior";
  waterproofingSqm: number;
  waterproofingVariant: "membrane" | "torch_on";
  pavingSqm: number;
  pressureSqm: number;
  pressureFullHouse: boolean;
  poolSqm: number;
  rubbleLoads: number;
  plumbingHours: number;
  electricalHours: number;
  steelworkHours: number;
  handymanHours: number;
  helderbergZone: boolean;
  applyFirstBookingPromo: boolean;
}

export interface EstimatorLineItem {
  id: EstimatorTradeId;
  label: string;
  detail: string;
  amount: number;
  isSolar?: boolean;
}

export interface EstimatorResult {
  items: EstimatorLineItem[];
  subtotal: number;
  promoDiscount: number;
  calloutFee: number;
  totalExclVat: number;
  deposit70: number;
  balance30: number;
}

export function calculateMultiTradeEstimate(input: EstimatorInput): EstimatorResult {
  const items: EstimatorLineItem[] = [];

  if (input.selected.solar) {
    const panels = Math.max(1, Math.round(input.solarPanels || 1));
    const base = solarBasePrice(panels);
    const amount = input.solarPlanDiscount ? Math.round(base * 0.85) : base;
    items.push({
      id: "solar",
      label: `Solar Panel Cleaning (${panels} panels)`,
      detail: input.solarPlanDiscount ? "Includes 15% 4–6 month plan discount" : "Once-off warranty-safe soft wash",
      amount,
      isSolar: true,
    });
  }

  if (input.selected.painting) {
    const sqm = Math.max(5, Math.round(input.paintingSqm || 5));
    const rate = input.paintingVariant === "exterior" ? 85 : 75;
    items.push({
      id: "painting",
      label: `${input.paintingVariant === "exterior" ? "Exterior" : "Interior"} Painting (${sqm}m²)`,
      detail: `2 coats @ R${rate}/m² starting rate`,
      amount: sqm * rate,
    });
  }

  if (input.selected.waterproofing) {
    const sqm = Math.max(2, Math.round(input.waterproofingSqm || 2));
    const rate = input.waterproofingVariant === "torch_on" ? 260 : 180;
    items.push({
      id: "waterproofing",
      label: `${input.waterproofingVariant === "torch_on" ? "Torch-On" : "Membrane"} Waterproofing (${sqm}m²)`,
      detail: `Surface prep + application @ R${rate}/m²`,
      amount: sqm * rate,
    });
  }

  if (input.selected.paving) {
    const sqm = Math.max(4, Math.round(input.pavingSqm || 4));
    items.push({
      id: "paving",
      label: `Paving Supply & Lay (${sqm}m²)`,
      detail: "Compacted bedding + brick paving @ R280/m²",
      amount: sqm * 280,
    });
  }

  if (input.selected.pressure_wash) {
    if (input.pressureFullHouse) {
      items.push({
        id: "pressure_wash",
        label: "Full Single-Storey Exterior Wash",
        detail: "Fixed package rate",
        amount: 2200,
      });
    } else {
      const sqm = Math.max(20, Math.round(input.pressureSqm || 20));
      const amount = Math.max(850, sqm * 25);
      items.push({
        id: "pressure_wash",
        label: `High-Pressure / Soft Wash (${sqm}m²)`,
        detail: "R25/m² (min R850 callout)",
        amount,
      });
    }
  }

  if (input.selected.pool_lining) {
    const sqm = Math.max(10, Math.round(input.poolSqm || 10));
    items.push({
      id: "pool_lining",
      label: `Pool Fibre Lining (${sqm}m²)`,
      detail: "Prep, fibreglass mat & topcoat @ R450/m²",
      amount: sqm * 450,
    });
  }

  if (input.selected.rubble) {
    const loads = Math.max(1, Math.round(input.rubbleLoads || 1));
    items.push({
      id: "rubble",
      label: `Rubble Removal (${loads} bakkie ${loads === 1 ? "load" : "loads"})`,
      detail: "Loaded, hauled & swept @ R1 800/load",
      amount: loads * 1800,
    });
  }

  if (input.selected.plumbing) {
    const hrs = Math.max(1, Math.round(input.plumbingHours || 1));
    const amount = 850 + (hrs - 1) * 550;
    items.push({
      id: "plumbing",
      label: `Plumbing (${hrs} ${hrs === 1 ? "hr" : "hrs"})`,
      detail: "R850 1st hr + R550/hr thereafter (excl. parts)",
      amount,
    });
  }

  if (input.selected.electrical) {
    const hrs = Math.max(1, Math.round(input.electricalHours || 1));
    const amount = 950 + (hrs - 1) * 650;
    items.push({
      id: "electrical",
      label: `Electrical (${hrs} ${hrs === 1 ? "hr" : "hrs"})`,
      detail: "R950 1st hr + R650/hr thereafter (excl. parts)",
      amount,
    });
  }

  if (input.selected.steelwork) {
    const hrs = Math.max(2, Math.round(input.steelworkHours || 2));
    items.push({
      id: "steelwork",
      label: `Steelwork & Welding (${hrs} hrs)`,
      detail: "Min 2 hrs @ R650/hr (excl. steel stock)",
      amount: hrs * 650,
    });
  }

  if (input.selected.handyman) {
    const hrs = Math.max(2, Math.round(input.handymanHours || 2));
    items.push({
      id: "handyman",
      label: `Handyman Repairs (${hrs} hrs)`,
      detail: "Min 2 hrs @ R380/hr",
      amount: hrs * 380,
    });
  }

  const subtotal = items.reduce((sum, item) => sum + item.amount, 0);
  const nonSolarSubtotal = items.filter((item) => !item.isSolar).reduce((sum, item) => sum + item.amount, 0);
  const promoDiscount = input.applyFirstBookingPromo && nonSolarSubtotal > 0 ? Math.round(nonSolarSubtotal * 0.1) : 0;
  const calloutFee = items.length === 0 || input.helderbergZone ? 0 : 350;
  const totalExclVat = Math.max(0, subtotal - promoDiscount + calloutFee);
  const deposit70 = Math.round(totalExclVat * 0.7);
  const balance30 = totalExclVat - deposit70;

  return {
    items,
    subtotal,
    promoDiscount,
    calloutFee,
    totalExclVat,
    deposit70,
    balance30,
  };
}
