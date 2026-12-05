import test from "node:test";
import assert from "node:assert/strict";
import {
  buildWhatsAppAutoReply,
  inferServiceFromMessage,
  normaliseZaPhone,
} from "../lib/whatsapp-bot.ts";
import { calculateMultiTradeEstimate } from "../lib/estimator-pricing.ts";

test("normaliseZaPhone converts SA local and international formats", () => {
  assert.equal(normaliseZaPhone("063 626 7093"), "27636267093");
  assert.equal(normaliseZaPhone("+27 (63) 626-7093"), "27636267093");
  assert.equal(normaliseZaPhone("123"), "");
});

test("inferServiceFromMessage maps menu numbers, keywords and photo-only messages", () => {
  assert.equal(inferServiceFromMessage("1", false), "Solar Panel Cleaning");
  assert.equal(inferServiceFromMessage("Need geyser leak fixed in Strand", false), "Waterproofing");
  assert.equal(inferServiceFromMessage("Burst geyser pipe in Strand", false), "Plumbing");
  assert.equal(inferServiceFromMessage("5", false), "Body Corporate Maintenance");
  assert.equal(inferServiceFromMessage("", true), "WhatsApp Photo Quote");
});

test("buildWhatsAppAutoReply responds with pricing and NextGen Solar branding", () => {
  const solarReply = buildWhatsAppAutoReply("1", false, "ENQ-101");
  assert.match(solarReply, /NextGen Solar/);
  assert.match(solarReply, /R550/);
  assert.match(solarReply, /ENQ-101/);

  const photoReply = buildWhatsAppAutoReply("", true, "ENQ-102");
  assert.match(photoReply, /photo/);
  assert.match(photoReply, /ENQ-102/);
});

test("calculateMultiTradeEstimate computes solar discount, NGX10 promo, callout and 70/30 split", () => {
  const baseInput = {
    selected: { solar: true, painting: true },
    solarPanels: 16, // R950 base
    solarPlanDiscount: true, // 85% of 950 = 808
    paintingSqm: 100,
    paintingVariant: "exterior", // 100 * R85 = R8500
    waterproofingSqm: 20,
    waterproofingVariant: "membrane",
    pavingSqm: 20,
    pressureSqm: 50,
    pressureFullHouse: false,
    poolSqm: 25,
    rubbleLoads: 1,
    plumbingHours: 1,
    electricalHours: 1,
    steelworkHours: 2,
    handymanHours: 2,
    helderbergZone: true,
    applyFirstBookingPromo: true, // 10% off non-solar (R8500 -> R850 discount)
  };

  const helderberg = calculateMultiTradeEstimate(baseInput);
  assert.equal(helderberg.calloutFee, 0);
  assert.equal(helderberg.promoDiscount, 850);
  // 808 + 8500 - 850 = 8458
  assert.equal(helderberg.totalExclVat, 8458);
  assert.equal(helderberg.deposit70 + helderberg.balance30, helderberg.totalExclVat);

  const extended = calculateMultiTradeEstimate({ ...baseInput, helderbergZone: false });
  assert.equal(extended.calloutFee, 350);
  assert.equal(extended.totalExclVat, 8458 + 350);
});
