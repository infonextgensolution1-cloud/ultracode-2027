import test from "node:test";
import assert from "node:assert/strict";
import { baseName, invoiceReference, jobNumber, monthPath, quoteReference } from "../lib/naming.ts";

test("quote and invoices share one number", () => {
  const quote = quoteReference("26", 126);
  assert.equal(quote, "NGMS-QUO-26-126");
  assert.equal(invoiceReference(quote, "deposit"), "NGMS-INV-26-126-DEP");
  assert.equal(invoiceReference(quote, "balance"), "NGMS-INV-26-126-FINAL");
  assert.equal(invoiceReference(quote, "full"), "NGMS-INV-26-126");
  assert.equal(jobNumber("NGMS-INV-26-126-FINAL"), "26-126");
});
test("older numbers are left alone", () => {
  assert.equal(invoiceReference("QT-20261201-ABC123", "full"), null);
});
test("file name and month folder", () => {
  assert.equal(baseName("NGMS-QUO-26-126", "Okkers / Zoë", "2026-12-05", "Solar Panel Cleaning"), "NGMS-QUO-26-126_Okkers-Zoe_2026-12-05_Solar-Panel-Cleaning");
  assert.deepEqual(monthPath("2026-12-05"), ["2026", "12 December"]);
});
