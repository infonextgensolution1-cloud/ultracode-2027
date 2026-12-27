import "server-only";
import { execFile } from "node:child_process";
import { mkdir, utimes, writeFile, readFile, open, rm, cp, stat } from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import { promisify } from "node:util";
import {
  DEFAULT_SYSTEM_NODE_BIN,
  NPM_CI_ARGS,
  deployPath,
  discardModulesBackup,
  restoreModules,
  setAsideModules,
  type ModulesBackup,
} from "./deploy-env";

const execFileAsync = promisify(execFile);

export const ULTRACODE_REPO_URL = "https://github.com/infonextgensolution1-cloud/ultracode-2027.git";

const STATUS_FILE = path.join(process.cwd(), "tmp", "last-deploy.json");
const LOCK_FILE = path.join(process.cwd(), "tmp", "deploy.lock");
const NEXT_DIR = path.join(process.cwd(), ".next");
const NEXT_BACKUP_DIR = path.join(process.cwd(), ".next.previous");
// A deploy that has held the lock longer than this is treated as crashed.
const LOCK_STALE_MS = 30 * 60 * 1000;

/**
 * Takes an exclusive deploy lock. Two deploys at once (a webhook redelivery, a push
 * landing while the admin button runs) would run `npm ci` and `next build` over the
 * same node_modules and .next and corrupt both.
 */
async function acquireDeployLock(): Promise<() => Promise<void>> {
  await mkdir(path.dirname(LOCK_FILE), { recursive: true });
  const claim = () => JSON.stringify({ pid: process.pid, at: new Date().toISOString() });
  try {
    const handle = await open(LOCK_FILE, "wx");
    await handle.writeFile(claim(), "utf8");
    await handle.close();
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
    let heldSince = 0;
    try {
      const held = JSON.parse(await readFile(LOCK_FILE, "utf8")) as { at?: string };
      heldSince = held.at ? Date.parse(held.at) : 0;
    } catch {
      heldSince = 0;
    }
    if (heldSince && Date.now() - heldSince < LOCK_STALE_MS) {
      throw new Error("A deployment is already running. Wait for it to finish before starting another.");
    }
    // The previous holder crashed or timed out; take the lock over.
    await writeFile(LOCK_FILE, claim(), "utf8");
  }
  return async () => {
    await rm(LOCK_FILE, { force: true }).catch(() => undefined);
  };
}

async function exists(target: string): Promise<boolean> {
  try {
    await stat(target);
    return true;
  } catch {
    return false;
  }
}

/** HostAfrica's built-in Node 22, when the server has it (see lib/server/deploy-env.ts). */
async function systemNodeBin(): Promise<string | null> {
  const bin = process.env.DEPLOY_NODE_BIN?.trim() || DEFAULT_SYSTEM_NODE_BIN;
  return (await exists(path.join(bin, "npm"))) ? bin : null;
}

async function runCmd(cmd: string, args: string[], timeoutMs = 240_000, extraEnv: NodeJS.ProcessEnv = {}): Promise<string> {
  const { stdout, stderr } = await execFileAsync(cmd, args, {
    cwd: process.cwd(),
    timeout: timeoutMs,
    maxBuffer: 8 * 1024 * 1024,
    env: {
      ...process.env,
      ...extraEnv,
      PATH: deployPath(process.env.PATH, await systemNodeBin()),
      CI: "1",
      NEXT_TELEMETRY_DISABLED: "1",
    },
  });
  return [stdout, stderr].filter(Boolean).join("\n").trim();
}

export async function getDeployStatus() {
  const safe = async (args: string[]) => runCmd("git", args, 10_000).catch(() => "");
  const [branch, commit, remote, subject] = await Promise.all([
    safe(["rev-parse", "--abbrev-ref", "HEAD"]),
    safe(["rev-parse", "--short", "HEAD"]),
    safe(["remote", "get-url", "origin"]),
    safe(["log", "-1", "--pretty=%s (%ci)"]),
  ]);
  let lastDeploy: Record<string, unknown> | null = null;
  try {
    lastDeploy = JSON.parse(await readFile(STATUS_FILE, "utf8")) as Record<string, unknown>;
  } catch {
    lastDeploy = null;
  }
  return {
    branch: branch || "unknown",
    commit: commit || "unknown",
    remote: remote || "not-git-checkout",
    subject: subject || "",
    ultracode_url: ULTRACODE_REPO_URL,
    webhook_configured: Boolean(process.env.DEPLOY_WEBHOOK_SECRET?.trim()),
    last_deploy: lastDeploy,
  };
}

/**
 * In-code HostAfrica DirectAdmin / Phusion Passenger self-updater.
 * Switches origin to ultracode-2027 (when requested), pulls main, installs locked
 * dependencies, runs safe additive DB migrations, builds Next.js, and touches tmp/restart.txt.
 */
export async function runSelfDeploy(opts?: { switchToUltracode?: boolean; trigger?: string }) {
  const steps: Array<{ step: string; ok: boolean; detail: string }> = [];
  const startedAt = new Date().toISOString();

  const step = async (label: string, fn: () => Promise<string>) => {
    const out = await fn();
    steps.push({ step: label, ok: true, detail: out.slice(-1500) });
  };

  let releaseLock: (() => Promise<void>) | null = null;
  // The node_modules that was in place before npm ci, kept until the deploy succeeds.
  let modulesBackup = null as ModulesBackup | null;
  try {
    releaseLock = await acquireDeployLock();
  } catch (error) {
    const msg = error instanceof Error ? error.message : "Could not take the deployment lock.";
    return {
      ok: false,
      trigger: opts?.trigger || "manual",
      started_at: startedAt,
      completed_at: new Date().toISOString(),
      error: msg,
      steps: [{ step: "Take deployment lock", ok: false, detail: msg }],
    };
  }

  // The commit to return to if this deploy fails part-way.
  const previousCommit = await runCmd("git", ["rev-parse", "HEAD"], 10_000).catch(() => "");

  try {
    if (opts?.switchToUltracode !== false) {
      await step("Set origin to ultracode-2027", async () => {
        const cur = await runCmd("git", ["remote", "get-url", "origin"], 10_000).catch(() => "");
        if (!cur) return runCmd("git", ["remote", "add", "origin", ULTRACODE_REPO_URL], 10_000);
        if (cur !== ULTRACODE_REPO_URL) return runCmd("git", ["remote", "set-url", "origin", ULTRACODE_REPO_URL], 10_000);
        return `Already pointing to ${ULTRACODE_REPO_URL}`;
      });
    }

    await step("Fetch & fast-forward main", async () => {
      await runCmd("git", ["fetch", "origin", "main"], 60_000);
      await runCmd("git", ["checkout", "main"], 15_000);
      return runCmd("git", ["pull", "--ff-only", "origin", "main"], 60_000);
    });

    await step("Install locked npm dependencies", async () => {
      // A node_modules link points at the shared CloudLinux folder, where builds fail.
      // Set the old tree aside (so a failed npm ci can put it back), then install into the app's own folder.
      modulesBackup = await setAsideModules(process.cwd());
      const nodeBin = await systemNodeBin();
      steps.push({
        step: "Node used for npm ci",
        ok: true,
        detail: nodeBin ?? "System Node not found, using PATH",
      });
      return runCmd("npm", NPM_CI_ARGS, 300_000);
    });

    if (process.env.DB_HOST && process.env.DB_NAME && process.env.DB_USER) {
      // Back up before touching the schema. README tells a human to do this; the webhook
      // and the admin button are the paths that actually get used. scripts/backup.sh needs
      // BACKUP_DIR and MEDIA_ROOT as well as DB_*; if those are not set we record a loud
      // warning and carry on rather than blocking every deploy on a missing variable.
      await step("Back up database and media", async () => {
        const mediaRoot = process.env.MEDIA_ROOT?.trim();
        if (!mediaRoot) {
          throw new Error("MEDIA_ROOT is not configured. Deployment stopped before migrations because media cannot be backed up safely.");
        }
        const mediaInfo = await stat(mediaRoot).catch(() => null);
        if (!mediaInfo?.isDirectory()) {
          throw new Error("MEDIA_ROOT is missing or is not a directory. Deployment stopped before migrations.");
        }

        // A missing BACKUP_DIR must not silently skip a production backup.
        // Default to a private folder under the hosting account home directory.
        const backupDir = path.resolve(
          process.env.BACKUP_DIR?.trim() || path.join(os.homedir(), "backups", "ngms"),
        );
        const publicRoot = path.resolve(process.cwd(), "public");
        if (backupDir === publicRoot || backupDir.startsWith(publicRoot + path.sep)) {
          throw new Error("BACKUP_DIR must be outside the public web directory.");
        }
        await mkdir(backupDir, { recursive: true, mode: 0o700 });
        const output = await runCmd(
          "bash",
          [path.join(process.cwd(), "scripts", "backup.sh")],
          300_000,
          { BACKUP_DIR: backupDir },
        );
        return output + "\\nBackup directory: " + backupDir;
      });
      await step("Apply additive database migrations", () =>
        runCmd("npm", ["run", "db:migrate"], 60_000),
      );
    }

    // Keep the last good build so a failed build can be put back.
    await step("Snapshot current build", async () => {
      if (!(await exists(NEXT_DIR))) return "No existing .next to snapshot";
      await rm(NEXT_BACKUP_DIR, { recursive: true, force: true });
      await cp(NEXT_DIR, NEXT_BACKUP_DIR, { recursive: true });
      return "Copied .next to .next.previous";
    });

    await step("Build production Next.js bundle", () =>
      runCmd("npm", ["run", "build"], 300_000),
    );

    // A build can exit non-zero late or leave a partial directory; refuse to restart on one.
    await step("Verify build output", async () => {
      if (!(await exists(path.join(NEXT_DIR, "BUILD_ID")))) {
        throw new Error("Build finished but .next/BUILD_ID is missing, so the bundle is incomplete.");
      }
      return "Found .next/BUILD_ID";
    });

    await step("Restart Phusion Passenger (tmp/restart.txt)", async () => {
      const tmpDir = path.join(process.cwd(), "tmp");
      const restartFile = path.join(tmpDir, "restart.txt");
      await mkdir(tmpDir, { recursive: true });
      const now = new Date();
      await writeFile(restartFile, now.toISOString() + "\n", "utf8");
      await utimes(restartFile, now, now).catch(() => undefined);
      return "Touched tmp/restart.txt";
    });

    await rm(NEXT_BACKUP_DIR, { recursive: true, force: true }).catch(() => undefined);
    await discardModulesBackup(modulesBackup);
    const newCommit = await runCmd("git", ["rev-parse", "--short", "HEAD"], 10_000).catch(() => "unknown");
    const summary = {
      ok: true,
      trigger: opts?.trigger || "manual",
      started_at: startedAt,
      completed_at: new Date().toISOString(),
      commit: newCommit,
      steps,
    };
    await mkdir(path.dirname(STATUS_FILE), { recursive: true });
    await writeFile(STATUS_FILE, JSON.stringify(summary, null, 2), "utf8");
    return summary;
  } catch (error) {
    const msg = error instanceof Error ? error.message : "Deployment step failed.";
    steps.push({ step: "error", ok: false, detail: msg.slice(-600) });

    // Put the last good code and build back, so the next Passenger restart boots a
    // working site instead of the half-written .next this failure left behind.
    try {
      // Put back the node_modules that was in place before npm ci, so it matches the old code and build.
      if (modulesBackup) {
        await restoreModules(process.cwd(), modulesBackup).catch((restoreError) => {
          steps.push({
            step: "Restore previous node_modules",
            ok: false,
            detail: String(restoreError).slice(-400),
          });
        });
      }
      if (previousCommit) await runCmd("git", ["reset", "--hard", previousCommit], 30_000);
      if (await exists(NEXT_BACKUP_DIR)) {
        await rm(NEXT_DIR, { recursive: true, force: true });
        await cp(NEXT_BACKUP_DIR, NEXT_DIR, { recursive: true });
        await rm(NEXT_BACKUP_DIR, { recursive: true, force: true }).catch(() => undefined);
      }
      const tmpDir = path.join(process.cwd(), "tmp");
      await mkdir(tmpDir, { recursive: true });
      const restartFile = path.join(tmpDir, "restart.txt");
      const now = new Date();
      await writeFile(restartFile, now.toISOString() + "\n", "utf8");
      await utimes(restartFile, now, now).catch(() => undefined);
      steps.push({
        step: "Roll back to previous build",
        ok: true,
        detail: previousCommit ? `Restored commit ${previousCommit.slice(0, 7)} and its build` : "Restored previous build",
      });
    } catch (rollbackError) {
      const rollbackMsg = rollbackError instanceof Error ? rollbackError.message : "Rollback failed.";
      steps.push({ step: "Roll back to previous build", ok: false, detail: rollbackMsg.slice(-400) });
    }

    const summary = {
      ok: false,
      trigger: opts?.trigger || "manual",
      started_at: startedAt,
      completed_at: new Date().toISOString(),
      error: msg.slice(0, 1200),
      steps,
    };
    await mkdir(path.dirname(STATUS_FILE), { recursive: true }).catch(() => undefined);
    await writeFile(STATUS_FILE, JSON.stringify(summary, null, 2), "utf8").catch(() => undefined);
    return summary;
  } finally {
    if (releaseLock) await releaseLock();
  }
}
