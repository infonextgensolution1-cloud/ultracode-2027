import test from "node:test";
import assert from "node:assert/strict";
import { parseSiteEvent, sanitisePath, sanitiseSource } from "../lib/analytics.ts";

test("paths keep only same-site paths without query or fragment", () => {
  assert.equal(sanitisePath("/services/solar-panel-cleaning?email=a@b.co#x"), "/services/solar-panel-cleaning");
  assert.equal(sanitisePath("https://evil.example/x"), "/");
  assert.equal(sanitisePath("//evil.example/x"), "/");
  assert.equal(sanitisePath(42), "/");
  assert.equal(sanitisePath("/has space"), "/");
  assert.equal(sanitisePath("/" + "a".repeat(400)).length, 200);
});

test("sources use the same slug rules as enquiries", () => {
  assert.equal(sanitiseSource("Facebook Ads!"), "facebook-ads");
  assert.equal(sanitiseSource("  "), "website");
  assert.equal(sanitiseSource(null), "website");
  assert.equal(sanitiseSource("a".repeat(60)).length, 40);
});

test("only known event names are accepted", () => {
  assert.equal(parseSiteEvent({ event: "page_view", path: "/", source: "website", device: "mobile" })?.event, "page_view");
  assert.equal(parseSiteEvent({ event: "drop_table", path: "/" }), null);
  assert.equal(parseSiteEvent(null), null);
  assert.equal(parseSiteEvent("text"), null);
});

test("device defaults to desktop unless explicitly mobile", () => {
  assert.equal(parseSiteEvent({ event: "call_click", device: "mobile" })?.device, "mobile");
  assert.equal(parseSiteEvent({ event: "call_click", device: "tablet" })?.device, "desktop");
  assert.equal(parseSiteEvent({ event: "call_click" })?.device, "desktop");
});

test("parsed events never carry extra fields", () => {
  const parsed = parseSiteEvent({ event: "whatsapp_click", path: "/contact", source: "google-ads", device: "desktop", email: "x@y.co", ip: "1.2.3.4" });
  assert.deepEqual(Object.keys(parsed).sort(), ["device", "event", "path", "source"]);
});
