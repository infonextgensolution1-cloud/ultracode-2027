import test from "node:test";
import assert from "node:assert/strict";
import { canAccessAdmin } from "../lib/admin-access.ts";

test("only the business owner can access the admin workspace", () => {
  assert.equal(canAccessAdmin({ role: "owner" }), true);
  for (const role of ["admin", "manager", "staff"]) {
    assert.equal(canAccessAdmin({ role }), false, `role ${role} must not access admin`);
  }
  assert.equal(canAccessAdmin(null), false);
  assert.equal(canAccessAdmin(undefined), false);
});
