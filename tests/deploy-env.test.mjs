import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, writeFile, readFile, readlink, symlink, lstat, rm, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import {
  DEFAULT_SYSTEM_NODE_BIN,
  NPM_CI_ARGS,
  deployPath,
  discardModulesBackup,
  restoreModules,
  setAsideModules,
} from "../lib/server/deploy-env.ts";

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

test("without a system Node the PATH is left as it was, so the existing npm still runs", () => {
  assert.equal(deployPath(`${VENV}:/usr/bin`, null), `${VENV}:/usr/bin`);
});

test("a real node_modules folder is set aside and restored after a failed install", async () => {
  const root = await mkdtemp(path.join(tmpdir(), "deploy-env-"));
  try {
    await mkdir(path.join(root, "node_modules", "pkg"), { recursive: true });
    await writeFile(path.join(root, "node_modules", "pkg", "index.js"), "ok");

    const backup = await setAsideModules(root);
    assert.deepEqual(backup, { dir: path.join(root, "node_modules.previous") });
    await assert.rejects(stat(path.join(root, "node_modules")));

    // Simulate npm ci failing part-way: it leaves a partial folder behind.
    await mkdir(path.join(root, "node_modules"));
    await restoreModules(root, backup);
    assert.equal(await readFile(path.join(root, "node_modules", "pkg", "index.js"), "utf8"), "ok");
    await assert.rejects(stat(path.join(root, "node_modules.previous")));
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("a node_modules symlink is unlinked, remembered, and re-linked on failure", async () => {
  const root = await mkdtemp(path.join(tmpdir(), "deploy-env-"));
  const shared = path.join(root, "shared-nodevenv");
  try {
    await mkdir(shared);
    await symlink(shared, path.join(root, "node_modules"));

    const backup = await setAsideModules(root);
    assert.deepEqual(backup, { link: shared });
    await assert.rejects(lstat(path.join(root, "node_modules")));

    await mkdir(path.join(root, "node_modules"));
    await restoreModules(root, backup);
    assert.equal(await readlink(path.join(root, "node_modules")), shared);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("a successful deploy discards the set-aside folder, and a missing node_modules is a no-op", async () => {
  const root = await mkdtemp(path.join(tmpdir(), "deploy-env-"));
  try {
    assert.equal(await setAsideModules(root), null);
    await mkdir(path.join(root, "node_modules"));
    const backup = await setAsideModules(root);
    await mkdir(path.join(root, "node_modules"));
    await discardModulesBackup(backup);
    await assert.rejects(stat(path.join(root, "node_modules.previous")));
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("npm ci installs the build tools", () => {
  assert.ok(NPM_CI_ARGS.includes("--include=dev"));
  assert.equal(NPM_CI_ARGS[0], "ci");
});
