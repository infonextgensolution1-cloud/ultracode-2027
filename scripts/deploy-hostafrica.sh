#!/usr/bin/env bash
# Deploy / update NextGen Solar on HostAfrica DirectAdmin (Phusion Passenger + Node 22).
# Usage on the HostAfrica server (inside each app root, e.g. nextgensolarmaintenance.co.za and nextgen.getmaintenance.co.za):
#   bash scripts/deploy-hostafrica.sh
set -euo pipefail

APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$APP_DIR"

ULTRACODE_URL="https://github.com/infonextgensolution1-cloud/ultracode-2027.git"
echo "==> Updating NextGen Solar in $APP_DIR (source of truth: ultracode-2027)"
if git remote get-url origin >/dev/null 2>&1; then
  git remote set-url origin "$ULTRACODE_URL"
else
  git remote add origin "$ULTRACODE_URL"
fi
git fetch origin main
git checkout main
git pull --ff-only origin main

# Use HostAfrica's built-in Node 22, not the CloudLinux nodevenv: its npm links
# node_modules to a shared folder, and builds fail with packages there.
SYSTEM_NODE_BIN="${DEPLOY_NODE_BIN:-/opt/alt/alt-nodejs22/root/usr/bin}"
if [[ -x "$SYSTEM_NODE_BIN/npm" ]]; then
  CLEAN_PATH="$(printf '%s' "$PATH" | tr ':' '\n' | grep -v '/nodevenv/' | paste -sd: -)"
  export PATH="$SYSTEM_NODE_BIN:$CLEAN_PATH"
  echo "==> Using Node from $SYSTEM_NODE_BIN ($(node -v))"
fi

echo "==> Installing locked dependencies (with build tools)"
if [[ -L node_modules ]]; then
  echo "    Removing node_modules link to the shared folder"
  rm node_modules
fi
npm ci --include=dev --no-audit --no-fund

if [[ -n "${DB_HOST:-}" && -n "${DB_NAME:-}" && -n "${DB_USER:-}" ]]; then
  echo "==> Running database migrations"
  npm run db:migrate
else
  echo "==> Skipping db:migrate (DB_* variables are managed in DirectAdmin runtime; run 'npm run db:migrate' manually if schema.sql changed)"
fi

echo "==> Building production Next.js bundle"
npm run build
if [[ ! -f .next/BUILD_ID ]]; then
  echo "!! Build finished but .next/BUILD_ID is missing; not restarting." >&2
  exit 1
fi

echo "==> Signalling Phusion Passenger to restart"
mkdir -p tmp
touch tmp/restart.txt

echo "==> Done! Live site restarted cleanly."
