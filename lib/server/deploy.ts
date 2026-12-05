import "server-only";
import { execFile } from "node:child_process";
import { mkdir, utimes, writeFile, readFile } from "node:fs/promises";
import path from "node:path";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

export const ULTRACODE_REPO_URL = "https://github.com/infonextgensolution1-cloud/ultracode-2027.git";

const STATUS_FILE = path.join(process.cwd(), "tmp", "last-deploy.json");

async function runCmd(cmd: string, args: string[], timeoutMs = 240_000): Promise<string> {
  const { stdout, stderr } = await execFileAsync(cmd, args, {
    cwd: process.cwd(),
    timeout: timeoutMs,
    maxBuffer: 8 * 1024 * 1024,
    env: { ...process.env, CI: "1", NEXT_TELEMETRY_DISABLED: "1" },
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
    steps.push({ step: label, ok: true, detail: out.slice(-500) });
  };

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

    await step("Install locked npm dependencies", () =>
      runCmd("npm", ["ci", "--no-audit", "--no-fund"], 180_000),
    );

    if (process.env.DB_HOST && process.env.DB_NAME && process.env.DB_USER) {
      await step("Apply additive database migrations", () =>
        runCmd("npm", ["run", "db:migrate"], 60_000),
      );
    }

    await step("Build production Next.js bundle", () =>
      runCmd("npm", ["run", "build"], 300_000),
    );

    await step("Restart Phusion Passenger (tmp/restart.txt)", async () => {
      const tmpDir = path.join(process.cwd(), "tmp");
      const restartFile = path.join(tmpDir, "restart.txt");
      await mkdir(tmpDir, { recursive: true });
      const now = new Date();
      await writeFile(restartFile, now.toISOString() + "\n", "utf8");
      await utimes(restartFile, now, now).catch(() => undefined);
      return "Touched tmp/restart.txt";
    });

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
    const summary = {
      ok: false,
      trigger: opts?.trigger || "manual",
      started_at: startedAt,
      completed_at: new Date().toISOString(),
      error: msg.slice(0, 400),
      steps,
    };
    await mkdir(path.dirname(STATUS_FILE), { recursive: true }).catch(() => undefined);
    await writeFile(STATUS_FILE, JSON.stringify(summary, null, 2), "utf8").catch(() => undefined);
    return summary;
  }
}
