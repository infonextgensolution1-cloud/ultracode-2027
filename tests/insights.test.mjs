import test from "node:test";
import assert from "node:assert/strict";
import { ageBucket, findClashes, findDuplicates, followUpStep, lastMonths, percent, reminderTone, scoreLead, toCsv } from "../lib/insights.ts";

test("debtors ageing boundaries", () => {
  assert.equal(ageBucket(null, "2026-12-02"), "Not due");
  assert.equal(ageBucket("2026-12-02", "2026-12-02"), "Not due");
  assert.equal(ageBucket("2026-11-02", "2026-12-02"), "1-30 days");
  assert.equal(ageBucket("2026-11-01", "2026-12-02"), "31-60 days");
  assert.equal(ageBucket("2026-01-01", "2026-12-02"), "90+ days");
});
test("reminder and follow-up rhythm", () => {
  assert.deepEqual([0, 8, 31].map(reminderTone), ["Friendly", "Firm", "Final notice"]);
  assert.deepEqual([1, 2, 5, 10].map(followUpStep), [null, "Day 2", "Day 5", "Day 10"]);
});
test("lead scoring", () => {
  const hot = scoreLead({ service: "Solar panel cleaning", area: "Strand", phone: "0631234567", email: "a@b.co", details: "", preferredDate: null, ageDays: 0 });
  assert.equal(hot.rating, "Hot");
  const old = scoreLead({ service: "Other", area: "", phone: "", email: "", details: "", preferredDate: null, ageDays: 9 });
  assert.deepEqual(old, { score: 0, rating: "Cold", stale: true });
});
test("clashes only for the same person", () => {
  const slot = (id, start, end, who) => ({ id, start, end, who });
  const found = findClashes([slot("a", "2026-12-03 08:00:00", "2026-12-03 10:00:00", "Sam"), slot("b", "2026-12-03 09:00:00", null, "sam"), slot("c", "2026-12-03 10:00:00", null, "Sam"), slot("d", "2026-12-03 09:00:00", null, "")]);
  assert.deepEqual([...found].sort(), ["a", "b"]);
});
test("duplicate customers", () => {
  const groups = findDuplicates([{ id: "1", name: "Ann", phone: "063 123 4567", email: "" }, { id: "2", name: "Anne", phone: "+27631234567", email: "" }]);
  assert.equal(groups.length, 1);
  assert.equal(groups[0].reason, "Same phone");
});
test("months and percentages", () => {
  assert.deepEqual(lastMonths("2026-02-15", 3), ["2025-12", "2026-01", "2026-02"]);
  assert.equal(percent(1, 0), 0);
});
test("CSV blocks formulas and quotes commas", () => {
  assert.equal(toCsv([{ a: "=1+1", b: "x,y", c: -5 }]), 'a,b,c\r\n\'=1+1,"x,y",-5\r\n');
});
test("CSV keeps international phone numbers intact", () => {
  assert.equal(toCsv([{ p: "+27 63 123 4567", f: "+1+cmd" }]), "p,f\r\n+27 63 123 4567,'+1+cmd\r\n");
});
