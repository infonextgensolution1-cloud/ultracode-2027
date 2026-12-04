#!/usr/bin/env bash
# Deploy / update NextGen Solar on HostAfrica DirectAdmin (Phusion Passenger + Node 22).
# Usage on the HostAfrica server (inside each app root, e.g. nextgensolarmaintenance.co.za and nextgen.getmaintenance.co.za):
#   bash scripts/deploy-hostafrica.sh
set -euo pipefail

APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$APP_DIR"

echo "==> Updating NextGen Solar in $APP_DIR"
git fetch origin main
git checkout main
git pull --ff-only origin main

echo "==> Installing locked dependencies"
npm ci --no-audit --no-fund

if [[ -n "${DB_HOST:-}" && -n "${DB_NAME:-}" && -n "${DB_USER:-}" ]]; then
  echo "==> Running database migrations"
  npm run db:migrate
else
  echo "==> Skipping db:migrate (DB_* variables are managed in DirectAdmin runtime; run 'npm run db:migrate' manually if schema.sql changed)"
fi

echo "==> Building production Next.js bundle"
npm run build

echo "==> Signalling Phusion Passenger to restart"
mkdir -p tmp
touch tmp/restart.txt

echo "==> Done! Live site restarted cleanly."
