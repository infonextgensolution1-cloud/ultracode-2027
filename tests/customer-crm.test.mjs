import test from "node:test";
import assert from "node:assert/strict";
import { matchCustomers, optionalCount, pickFrom, propertyLine, CUSTOMER_TYPES } from "../lib/customer-crm.ts";

const people = [
  { id: "a", display_name: "Ann", primary_phone: "+27 63 138 7945", primary_email: "" },
  { id: "b", display_name: "Ben", primary_phone: "", primary_email: "Ben@Example.co.za" },
  { id: "c", display_name: "Cal", primary_phone: "021 000 0000", primary_email: "", contact_phones: "0631387945|", contact_emails: "" },
  { id: "d", display_name: "Dee", primary_phone: "082 111 2222", primary_email: "dee@example.co.za" },
];

test("matches by phone in any format, then by email, including contact people", () => {
  const found = matchCustomers("063 138 7945", "ben@example.co.za", people);
  assert.deepEqual(found.map(m => [m.id, m.reason]), [["a", "phone"], ["c", "phone"], ["b", "email"]]);
});

test("no phone and no email means no matches", () => {
  assert.deepEqual(matchCustomers("", "", people), []);
  assert.deepEqual(matchCustomers("123", "", people), []);
});

test("both phone and email ranks first", () => {
  assert.equal(matchCustomers("0821112222", "DEE@example.co.za", people)[0].reason, "phone and email");
});

test("form helpers", () => {
  assert.equal(pickFrom(CUSTOMER_TYPES, "Body corporate", "Individual"), "Body corporate");
  assert.equal(pickFrom(CUSTOMER_TYPES, "Hacker", "Individual"), "Individual");
  assert.equal(optionalCount("", "x"), null);
  assert.equal(optionalCount("24", "x"), 24);
  assert.throws(() => optionalCount("2.5", "the panel count"), /panel count/);
  assert.equal(propertyLine({ label: "Unit 12", address: "5 Main Rd", suburb: "Strand" }), "Unit 12 · 5 Main Rd, Strand");
  assert.equal(propertyLine({ label: "5 Main Rd", address: "5 Main Rd", suburb: "" }), "5 Main Rd");
});
