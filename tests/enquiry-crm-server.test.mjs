// Runs the real server code with a stand-in for the database, so no MariaDB is needed.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { registerHooks } from "node:module";

const root = new URL("../", import.meta.url);
const source = code => "data:text/javascript," + encodeURIComponent(code);
const stubs = {
  "server-only": source(""),
  "@/lib/server/auth": source("export const requestIpHash = () => 'hash';"),
  "@/lib/server/db": source(`
    const db = globalThis.fakeDb;
    export const execute = (sql, values) => db.run(sql, values, false);
    export const executeOn = async (connection, sql, values) => [await db.run(sql, values, true)];
    export const rows = async (sql, values) => db.run(sql, values, false);
    export const row = async (sql, values) => (await db.run(sql, values, false))[0] ?? null;
    export const transaction = work => work({});`),
};
registerHooks({
  resolve(specifier, context, next) {
    if (stubs[specifier]) return { url: stubs[specifier], shortCircuit: true };
    if (specifier.startsWith("@/")) return next(new URL(specifier.slice(2) + ".ts", root).href, context);
    return next(specifier, context);
  },
});

let writes = [];
let status = "New";
globalThis.fakeDb = {
  async run(sql, values, inTransaction) {
    if (/^\s*SELECT/.test(sql)) return /FROM enquiries/.test(sql) ? [{ id: "x", status, created_at: "2026-12-14 06:00:00" }] : [];
    writes.push({ sql, values, inTransaction });
    return { affectedRows: 1 };
  },
};
const { handleEnquiryCrm } = await import("../lib/server/enquiry-crm.ts");

const id = "3b990925-c412-49c3-bd1f-b9b08b70ef96";
const user = { id: "u", name: "Owner", email: "", role: "owner" };
const call = (method, path, input) => { writes = []; return handleEnquiryCrm(new Request("http://localhost/"), method, ["enquiries", ...path], input, user); };
// A rejected change may come back as a thrown error or as a 400 response; accept either.
async function rejected(promise, pattern) {
  let message = "";
  try {
    const response = await promise;
    if (!response || response.status < 400) assert.fail("Expected the change to be refused.");
    message = (await response.json()).error ?? "";
  } catch (error) {
    if (error.name === "AssertionError") throw error;
    message = error.message;
  }
  assert.match(message, pattern);
}
const timeline = () => writes.filter(write => write.sql.includes("INTO enquiry_activity")).map(write => write.values[2]);

test("Lost needs a reason, and a stage change writes to the timeline", async () => {
  await rejected(call("PATCH", [id, "stage"], { status: "Lost" }), /why the enquiry was lost/);
  assert.equal(writes.length, 0);
  const response = await call("PATCH", [id, "stage"], { status: "Lost", lost_reason: "Price" });
  assert.equal(response.status, 200);
  assert.ok("item" in await response.json());
  assert.deepEqual(timeline(), ["stage_change"]);
});

test("tapping Call is logged on the timeline and does not move a new enquiry to Contacted", async () => {
  status = "New";
  await call("POST", [id, "activity"], { kind: "call_tap", body: "Tapped Call" });
  assert.deepEqual(timeline(), ["call_tap"]);
  assert.ok(!writes.some(write => /status='Contacted'/.test(write.sql)));
});

test("quick add rejects a phone number that is not one", async () => {
  await rejected(call("POST", ["quick-add"], { customer_name: "Sam", phone: "abc", service: "Painting" }), /full phone number/);
  assert.equal((await call("POST", ["quick-add"], { customer_name: "Sam", phone: "063 000 0000", service: "Painting" })).status, 201);
});

test("next-step dates must be sensible", async () => {
  await rejected(call("PATCH", [id, "next-step"], { next_step: "x", next_step_at: "+020000-01-01T00:00:00Z" }), /valid date/);
});

test("the staging file list names real files and no public pages", () => {
  const files = readFileSync(new URL("scripts/staging-files.txt", root), "utf8").split(/\r?\n/).filter(Boolean);
  for (const file of files) {
    assert.ok(existsSync(new URL(file.split("/").map(encodeURIComponent).join("/"), root)), file + " is missing");
    assert.doesNotMatch(file, /^(app\/\(site\)\/|public\/|components\/(home|site-header|PublicShell))/);
  }
  for (const needed of ["database/schema.sql", "scripts/migrate.mjs", "lib/server/enquiry-crm.ts"]) assert.ok(files.includes(needed), needed);
});
