import test from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_SYSTEM_NODE_BIN, NPM_CI_ARGS, deployPath } from "../lib/server/deploy-env.ts";

const VENV = "/home/getmaint/nodevenv/domains/nextgen.getmaintenance.co.za/ngms-app/22/bin";

test("deploy PATH puts the system Node first and drops the shared nodevenv", () => {
  const path = deployPath(`${VENV}:/usr/local/bin:/usr/bin:/bin`, DEFAULT_SYSTEM_NODE_BIN);
  assert.equal(path, `${DEFAULT_SYSTEM_NODE_BIN}:/usr/local/bin:/usr/bin:/bin`);
  assert.ok(!path.includes("/nodevenv/"));
});

test("deploy PATH does not repeat the system Node and copes with an empty PATH", () => {
  assert.equal(deployPath(`${DEFAULT_SYSTEM_NODE_BIN}:/usr/bin`, DEFAULT_SYSTEM_NODE_BIN), `${DEFAULT_SYSTEM_NODE_BIN}:/usr/bin`);
  assert.equal(deployPath(undefined, DEFAULT_SYSTEM_NODE_BIN), DEFAULT_SYSTEM_NODE_BIN);
});

test("without a system Node the PATH still leaves out the nodevenv", () => {
  assert.equal(deployPath(`${VENV}:/usr/bin`, null), "/usr/bin");
});

test("npm ci installs the build tools", () => {
  assert.ok(NPM_CI_ARGS.includes("--include=dev"));
  assert.equal(NPM_CI_ARGS[0], "ci");
});
