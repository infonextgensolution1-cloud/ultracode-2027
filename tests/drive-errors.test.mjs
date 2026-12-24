import test from "node:test";
import assert from "node:assert/strict";
import net from "node:net";
import { DriveError, driveErrorCode, driveErrorText, neverConnected } from "../lib/drive-errors.ts";

const failed = cause => new TypeError("fetch failed", { cause });

test("a real refused connection gives its reason, not \"fetch failed\"", async () => {
  const server = net.createServer().listen(0, "127.0.0.1");
  await new Promise(resolve => server.once("listening", resolve));
  const { port } = server.address();
  await new Promise(resolve => server.close(resolve));
  const error = await fetch(`http://127.0.0.1:${port}/token`).catch(e => e);
  assert.equal(error.message, "fetch failed");
  assert.equal(driveErrorCode(error), "network-ECONNREFUSED");
  assert.equal(neverConnected(error), true);
});
test("only requests that never reached Google may be repeated", () => {
  assert.equal(neverConnected(failed({ code: "ETIMEDOUT", errors: [] })), true);
  assert.equal(neverConnected(failed({ code: "ETIMEDOUT", syscall: "read" })), false);
  assert.equal(neverConnected(failed({ code: "ECONNRESET" })), false);
  assert.equal(neverConnected(failed({ code: "UND_ERR_SOCKET" })), false);
  assert.equal(neverConnected(new Error("other")), false);
});
test("codes never carry text the host firewall could block", () => {
  for (const error of [failed({ code: "EAI_AGAIN" }), failed(undefined), new DriveError("google-bad request", "x"), new Error("fetch failed"), "x"])
    assert.match(driveErrorCode(error), /^[A-Za-z0-9_-]+$/);
  assert.equal(driveErrorCode(new DriveError("google-invalid_client", "x")), "google-invalid_client");
});
test("every code reads as a message", () => {
  assert.match(driveErrorText("network-ETIMEDOUT"), /could not reach Google.*network-ETIMEDOUT/);
  assert.match(driveErrorText("google-invalid_client"), /GOOGLE_CLIENT_SECRET/);
  assert.doesNotMatch(driveErrorText("<b>x</b>"), /</);
});
