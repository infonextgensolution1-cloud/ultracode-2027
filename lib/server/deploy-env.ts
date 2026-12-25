// How the in-code updater runs npm on HostAfrica (CloudLinux Node.js selector).
//
// The site runs under Passenger with the CloudLinux "nodevenv" first on PATH. That
// npm is a wrapper: it turns node_modules into a link to a shared folder under
// ~/nodevenv and installs there. Builds fail with packages in that shared folder,
// so a deploy that used it on 24 Dec 2026 left the live site with no finished build.
// The updater uses HostAfrica's built-in Node 22 instead, which installs into the
// app's own node_modules folder, the way the working manual rebuilds do.

import { lstat, readlink, rename, rm, symlink, unlink } from "node:fs/promises";
import path from "node:path";

export const DEFAULT_SYSTEM_NODE_BIN = "/opt/alt/alt-nodejs22/root/usr/bin";

/**
 * PATH for deploy commands. When a system Node is found it goes first and every nodevenv
 * entry is removed. When none is found the PATH is left as it was, so the existing npm still works.
 */
export function deployPath(currentPath: string | undefined, systemNodeBin: string | null): string {
  if (!systemNodeBin) return currentPath || "";
  const kept = (currentPath || "")
    .split(":")
    .filter((entry) => entry && !entry.includes("/nodevenv/") && entry !== systemNodeBin);
  return [systemNodeBin, ...kept].join(":");
}

/** npm ci arguments: build tools (Tailwind, PostCSS, TypeScript) are needed for `next build`. */
export const NPM_CI_ARGS = ["ci", "--include=dev", "--no-audit", "--no-fund"];

/** What was moved out of the way so a failed install can put the old node_modules back. */
export type ModulesBackup = { link?: string; dir?: string };

/**
 * Moves the app's node_modules aside before npm ci. A symlink (to the shared CloudLinux folder)
 * is only unlinked, and its target is remembered. A real folder is renamed to node_modules.previous.
 */
export async function setAsideModules(root: string): Promise<ModulesBackup | null> {
  const modules = path.join(root, "node_modules");
  const info = await lstat(modules).catch(() => null);
  if (info?.isSymbolicLink()) {
    const link = await readlink(modules);
    await unlink(modules);
    return { link };
  }
  if (info) {
    const dir = path.join(root, "node_modules.previous");
    await rm(dir, { recursive: true, force: true });
    await rename(modules, dir);
    return { dir };
  }
  return null;
}

/** Removes whatever npm ci left behind and puts the set-aside node_modules back. */
export async function restoreModules(root: string, backup: ModulesBackup): Promise<void> {
  const modules = path.join(root, "node_modules");
  await rm(modules, { recursive: true, force: true });
  if (backup.link) await symlink(backup.link, modules);
  else if (backup.dir) await rename(backup.dir, modules);
}

/** Deletes the set-aside folder once the deploy has succeeded. A symlink needs no cleanup. */
export async function discardModulesBackup(backup: ModulesBackup | null): Promise<void> {
  if (backup?.dir) await rm(backup.dir, { recursive: true, force: true }).catch(() => undefined);
}
