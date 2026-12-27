#!/usr/bin/env bash
# Puts the whole of one GitHub branch (public pages included) on staging.getmaintenance.co.za
# for review. Use it for public-page changes; stage-branch.sh stays the admin-only route.
# Same safety checks as stage-branch.sh: staging must be its own app and database. Never touches
# the live app. If the build fails, staging's previous code is restored and rebuilt.
# Run in the HostAfrica DirectAdmin terminal:
#   nohup bash ~/stage-public.sh BRANCH > ~/stage-public.log 2>&1 &
# then check with: tail -5 ~/stage-public.log
set -euo pipefail

BRANCH="${1:?Give the branch name, for example feat/enquiries-crm-phase1}"
APP="$HOME/domains/staging.getmaintenance.co.za/ngms-v4-app/ngms-main"
VENV="$HOME/nodevenv/domains/staging.getmaintenance.co.za/ngms-v4-app/ngms-main/22/bin/activate"
LIVE_APP="$HOME/domains/nextgen.getmaintenance.co.za/ngms-app"
LIVE_DB="getmaint_ngms_staging" # the live site's database, despite its name
STAMP="$(date +%Y%m%d-%H%M)"
WORK="$HOME/builds/stage-public-$STAMP"

[[ "$BRANCH" =~ ^[A-Za-z0-9._/-]+$ ]] || { echo "STOPPED: odd branch name."; exit 1; }
[[ -d "$APP" && -f "$VENV" ]] || { echo "STOPPED: staging app folder or Node 22 not found."; exit 1; }

echo "==> Checking that staging is its own app, separate from the live site"
if [[ -e "$LIVE_APP" && "$(readlink -f "$APP")" == "$(readlink -f "$LIVE_APP")" ]]; then
  echo "STOPPED: the staging folder is the live app's folder. Nothing was changed."; exit 1
fi
STAGING_ROOT="$(sed -n 's/^PassengerAppRoot "\(.*\)"$/\1/p' "$HOME/domains/staging.getmaintenance.co.za/public_html/.htaccess" 2>/dev/null | head -1)"
if [[ "$(readlink -f "${STAGING_ROOT:-/nonexistent}")" != "$(readlink -f "$APP")" ]]; then
  echo "STOPPED: staging.getmaintenance.co.za does not run from $APP. Nothing was changed."; exit 1
fi
for site in nextgensolarmaintenance.co.za nextgen.getmaintenance.co.za; do
  root="$(sed -n 's/^PassengerAppRoot "\(.*\)"$/\1/p' "$HOME/domains/$site/public_html/.htaccess" 2>/dev/null | head -1)"
  if [[ -n "$root" && "$(readlink -f "$root")" == "$(readlink -f "$APP")" ]]; then
    echo "STOPPED: the live site $site runs from the staging folder. Nothing was changed."; exit 1
  fi
done

echo "==> Reading the staging app's database settings"
DB_SETTINGS="$(python3 - "$APP" <<'PY'
import json, os, shlex, sys
app = sys.argv[1]
path = os.path.expanduser("~/.cl.selector/node-selector.json")
try:
    data = json.load(open(path))
except Exception:
    sys.exit(0)
found = {}
def walk(node, trail):
    if isinstance(node, dict):
        env = node.get("env_vars")
        here = " ".join(trail + [str(v) for v in node.values() if isinstance(v, str)])
        if isinstance(env, dict) and ("staging.getmaintenance.co.za/ngms-v4-app/ngms-main" in here or app in here):
            found.update(env)
        for key, value in node.items():
            walk(value, trail + [str(key)])
    elif isinstance(node, list):
        for value in node:
            walk(value, trail)
walk(data, [])
for key in ("DB_HOST", "DB_PORT", "DB_USER", "DB_PASSWORD", "DB_NAME"):
    if found.get(key):
        print(f"export {key}={shlex.quote(str(found[key]))}")
live = set()
def walk_live(node, trail):
    if isinstance(node, dict):
        env = node.get("env_vars")
        here = " ".join(trail + [str(v) for v in node.values() if isinstance(v, str)])
        if isinstance(env, dict) and "staging.getmaintenance.co.za" not in here and env.get("DB_NAME"):
            live.add(str(env["DB_NAME"]))
        for key, value in node.items():
            walk_live(value, trail + [str(key)])
    elif isinstance(node, list):
        for value in node:
            walk_live(value, trail)
walk_live(data, [])
print(f"export OTHER_APP_DBS={shlex.quote(' '.join(sorted(live)))}")
PY
)"
eval "$DB_SETTINGS"
if [[ -z "${DB_NAME:-}" || -z "${DB_USER:-}" ]]; then
  echo "STOPPED: no database is set for the staging app. Nothing was changed."; exit 1
fi
if [[ "$DB_NAME" == "$LIVE_DB" || " ${OTHER_APP_DBS:-} " == *" $DB_NAME "* ]]; then
  echo "STOPPED: staging uses the same database as the live site ($DB_NAME). Nothing was changed."; exit 1
fi
echo "    staging database: $DB_NAME"

echo "==> Backing up staging code and database"
mkdir -p "$HOME/backups" "$WORK"
tar -czf "$HOME/backups/staging-code-$STAMP.tar.gz" -C "$APP" --exclude=node_modules --exclude=.next.pre-bento .
if command -v mysqldump >/dev/null; then
  MYSQL_PWD="$DB_PASSWORD" mysqldump -h "${DB_HOST:-localhost}" -P "${DB_PORT:-3306}" -u "$DB_USER" --single-transaction "$DB_NAME" > "$HOME/backups/staging-db-$STAMP.sql"
  echo "    database backup: ~/backups/staging-db-$STAMP.sql"
fi

echo "==> Downloading $BRANCH"
curl -fsSL "https://codeload.github.com/infonextgensolution1-cloud/ultracode-2027/tar.gz/refs/heads/$BRANCH" -o "$WORK/src.tar.gz"
tar -xzf "$WORK/src.tar.gz" -C "$WORK" --strip-components=1
rm -f "$WORK/src.tar.gz"

PACKAGES_CHANGED=0
if ! cmp -s "$WORK/package-lock.json" "$APP/package-lock.json"; then
  PACKAGES_CHANGED=1
  echo "    staging's installed packages differ from the branch: they will be reinstalled to match"
fi

echo "==> Copying the branch over staging (server settings, uploads and packages are kept)"
tar -C "$WORK" --exclude=./node_modules --exclude=./.next --exclude='./.env*' --exclude=./tmp -cf - . | tar -C "$APP" -xf -

# shellcheck disable=SC1090
source "$VENV"
cd "$APP"
if [[ "$PACKAGES_CHANGED" == 1 ]]; then
  echo "==> Installing the branch's packages (takes a few minutes)"
  if ! npm ci --no-audit --no-fund; then
    echo "==> Install failed: restoring staging's previous code and packages"
    tar -xzf "$HOME/backups/staging-code-$STAMP.tar.gz" -C "$APP"
    npm ci --no-audit --no-fund || true
    echo "STAGING_FAILED $BRANCH: package install failed, staging restored"; exit 1
  fi
fi
echo "==> Updating the staging database"
npm run db:migrate

build() { NODE_OPTIONS='--no-network-family-autoselection --dns-result-order=ipv4first' SITE_URL=https://staging.getmaintenance.co.za npm run build; }
echo "==> Building (takes a few minutes)"
if ! build; then
  echo "==> Build failed: restoring staging's previous code"
  tar -xzf "$HOME/backups/staging-code-$STAMP.tar.gz" -C "$APP"
  [[ "$PACKAGES_CHANGED" == 1 ]] && { npm ci --no-audit --no-fund || true; }
  build || true
  mkdir -p tmp && touch tmp/restart.txt
  echo "STAGING_FAILED $BRANCH: staging restored to its previous code"; exit 1
fi

mkdir -p tmp && touch tmp/restart.txt
echo "STAGING_DONE $BRANCH $(date '+%H:%M')"
