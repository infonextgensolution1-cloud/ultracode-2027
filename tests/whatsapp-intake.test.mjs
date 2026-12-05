import test from "node:test";
import assert from "node:assert/strict";
import { detectSuburb, isMenuChoice, planIntakeReply, refineService } from "../lib/whatsapp-bot.ts";

const base = { isNew: false, status: "New", text: "", hasPhoto: false, area: "", service: "General Maintenance", sent: ["greeting"], reference: "NGS-1" };

test("detectSuburb finds service areas however they are typed", () => {
  assert.equal(detectSuburb("I'm in gordons bay"), "Gordon's Bay");
  assert.equal(detectSuburb("Gordon’s Bay"), "Gordon's Bay");
  assert.equal(detectSuburb("SOMERSET WEST please"), "Somerset West");
  assert.equal(detectSuburb("my roof is stranded"), "");
});

test("refineService only replaces an unknown service", () => {
  assert.equal(refineService("WhatsApp Photo Quote", "geyser burst", false), "Plumbing");
  assert.equal(refineService("Paving", "and the gate light", false), "Paving");
  assert.equal(refineService("General Maintenance", "Strand", false), "General Maintenance");
});

test("first message gets one greeting", () => {
  const plan = planIntakeReply({ ...base, isNew: true, sent: [], text: "hi" });
  assert.equal(plan.kind, "greeting");
});

test("follow-up text asks only for what is missing, once", () => {
  const plan = planIntakeReply({ ...base, text: "paving", service: "Paving", hasPhoto: true });
  assert.equal(plan.kind, "missing");
  assert.match(plan.text, /suburb/);
  assert.doesNotMatch(plan.text, /photo/);
  assert.equal(planIntakeReply({ ...base, text: "hello?", sent: ["greeting", "missing"] }), null);
});

test("extra photos stay silent while details are missing", () => {
  assert.equal(planIntakeReply({ ...base, hasPhoto: true }), null);
});

test("complete details are confirmed once", () => {
  const full = { ...base, service: "Paving", area: "Strand", hasPhoto: true, text: "Strand" };
  assert.equal(planIntakeReply(full).kind, "complete");
  assert.equal(planIntakeReply({ ...full, sent: ["greeting", "complete"] }), null);
  assert.equal(planIntakeReply({ ...full, isNew: true, sent: [] }).kind, "complete");
});

test("a menu number gets the matching rates once", () => {
  assert.ok(isMenuChoice(" 1 "));
  const plan = planIntakeReply({ ...base, text: "1", service: "Solar Panel Cleaning" });
  assert.equal(plan.kind, "menu");
  assert.match(plan.text, /R550/);
  assert.equal(planIntakeReply({ ...base, text: "1", sent: ["greeting", "menu", "missing"] }), null);
});

test("no automated replies once staff have taken the enquiry over", () => {
  for (const status of ["Contacted", "Quoted"]) {
    assert.equal(planIntakeReply({ ...base, status, text: "1" }), null);
  }
});
