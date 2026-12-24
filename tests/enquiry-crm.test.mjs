import test from "node:test";
import assert from "node:assert/strict";
import { STAFF_CONTACT_KINDS, TAP_KINDS, enquiryFlags, firstReplyMessage, inboxRank, isOpenStage, normaliseStage, parseDbTime, phoneKey, suggestedNextStep } from "../lib/enquiry-crm.ts";

const now = new Date("2026-12-14T08:00:00Z");

test("old status names map to the new stages", () => {
  assert.equal(normaliseStage("Converted"), "Won");
  assert.equal(normaliseStage("Closed"), "Lost");
  assert.equal(normaliseStage("Site visit"), "Site visit");
  assert.equal(normaliseStage("Nonsense"), null);
  assert.equal(isOpenStage("On hold"), true);
  assert.equal(isOpenStage("Converted"), false);
});

test("database times are read as UTC", () => {
  assert.equal(parseDbTime("2026-12-14 06:00:00").toISOString(), "2026-12-14T06:00:00.000Z");
  assert.equal(parseDbTime(""), null);
});

test("waiting on you when the customer wrote last", () => {
  const base = { status: "New", nextStepAt: null, now };
  assert.equal(enquiryFlags({ ...base, lastCustomerAt: "2026-12-14 07:00:00", lastStaffContactAt: null }).waitingOnYou, true);
  assert.equal(enquiryFlags({ ...base, lastCustomerAt: "2026-12-14 07:00:00", lastStaffContactAt: "2026-12-14 07:30:00" }).waitingOnYou, false);
  assert.equal(enquiryFlags({ ...base, status: "Contacted", lastCustomerAt: "2026-12-14 07:45:00", lastStaffContactAt: "2026-12-14 07:30:00" }).waitingOnYou, true);
  assert.equal(enquiryFlags({ ...base, status: "On hold", lastCustomerAt: "2026-12-14 07:45:00", lastStaffContactAt: null }).waitingOnYou, false);
  assert.equal(enquiryFlags({ ...base, status: "Won", lastCustomerAt: "2026-12-14 07:45:00", lastStaffContactAt: null }).waitingOnYou, false);
});

test("overdue when the next-step date has passed on an open enquiry", () => {
  const base = { lastCustomerAt: null, lastStaffContactAt: null, now };
  assert.equal(enquiryFlags({ ...base, status: "Quoted", nextStepAt: "2026-12-14 07:59:00" }).overdue, true);
  assert.equal(enquiryFlags({ ...base, status: "Quoted", nextStepAt: "2026-12-14 08:01:00" }).overdue, false);
  assert.equal(enquiryFlags({ ...base, status: "Lost", nextStepAt: "2026-12-01 08:00:00" }).overdue, false);
});

test("suggested next steps", () => {
  assert.equal(suggestedNextStep("New", now).dueAt.toISOString(), "2026-12-14T10:00:00.000Z");
  assert.equal(suggestedNextStep("Quoted", now).text, "Follow up on the quote");
  assert.equal(suggestedNextStep("Site visit", now).dueAt, null);
  assert.equal(suggestedNextStep("Won", now), null);
});

test("inbox puts waiting, then overdue, then score first", () => {
  const item = (id, waitingOnYou, overdue, score, createdAt = "2026-12-01") => ({ id, waitingOnYou, overdue, score, createdAt });
  const sorted = [item("c", false, false, 90), item("b", false, true, 10), item("a", true, false, 0), item("d", false, false, 90, "2026-12-10")].sort(inboxRank);
  assert.deepEqual(sorted.map(x => x.id), ["a", "b", "d", "c"]);
});

test("phone numbers match across formats", () => {
  assert.equal(phoneKey("063 138 7945"), phoneKey("+27 63 138 7945"));
  assert.equal(phoneKey("123"), "");
});

test("first reply uses the first name", () => {
  assert.match(firstReplyMessage("Hermann Smit", "Solar panel cleaning"), /^Hi Hermann, thanks for your solar panel cleaning enquiry/);
});

test("sending a quote counts as contact; tapping Call or WhatsApp does not", () => {
  assert.ok(STAFF_CONTACT_KINDS.includes("quote_sent"));
  for (const kind of TAP_KINDS) assert.ok(!STAFF_CONTACT_KINDS.includes(kind));
});
