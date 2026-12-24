// How the in-code updater runs npm on HostAfrica (CloudLinux Node.js selector).
//
// The site runs under Passenger with the CloudLinux "nodevenv" first on PATH. That
// npm is a wrapper: it turns node_modules into a link to a shared folder under
// ~/nodevenv and installs there. Builds fail with packages in that shared folder,
// so a deploy that used it on 24 Dec 2026 left the live site with no finished build.
// The updater uses HostAfrica's built-in Node 22 instead, which installs into the
// app's own node_modules folder, the way the working manual rebuilds do.

export const DEFAULT_SYSTEM_NODE_BIN = "/opt/alt/alt-nodejs22/root/usr/bin";

/** PATH for deploy commands: the system Node first, with every nodevenv entry removed. */
export function deployPath(currentPath: string | undefined, systemNodeBin: string | null): string {
  const kept = (currentPath || "")
    .split(":")
    .filter((entry) => entry && !entry.includes("/nodevenv/") && entry !== systemNodeBin);
  return (systemNodeBin ? [systemNodeBin, ...kept] : kept).join(":");
}

/** npm ci arguments: build tools (Tailwind, PostCSS, TypeScript) are needed for `next build`. */
export const NPM_CI_ARGS = ["ci", "--include=dev", "--no-audit", "--no-fund"];
