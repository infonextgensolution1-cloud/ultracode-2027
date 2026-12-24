#!/usr/bin/env bash
# Puts the admin changes of one GitHub branch on staging.getmaintenance.co.za for review.
# Only the files listed in scripts/staging-files.txt are copied, so staging's public pages and
# homepage design stay exactly as they are. Never touches the live app.
# Run in the HostAfrica DirectAdmin terminal:
#   nohup bash ~/stage-branch.sh BRANCH > ~/stage-branch.log 2>&1 &
# then check with: tail -5 ~/stage-branch.log
set -euo pipefail

BRANCH="${1:?Give the branch name, for example feat/enquiries-crm-phase1}"
APP="$HOME/domains/staging.getmaintenance.co.za/ngms-v4-app/ngms-main"
VENV="$HOME/nodevenv/domains/staging.getmaintenance.co.za/ngms-v4-app/ngms-main/22/bin/activate"
LIVE_APP="$HOME/domains/nextgen.getmaintenance.co.za/ngms-app"
LIVE_DB="getmaint_ngms_staging" # the live site's database, despite its name
STAMP="$(date +%Y%m%d-%H%M)"
WORK="$HOME/builds/stage-$STAMP"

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

LIST="$WORK/scripts/staging-files.txt"
[[ -s "$LIST" ]] || { echo "STOPPED: the branch has no scripts/staging-files.txt. Nothing was changed."; exit 1; }
while IFS= read -r file; do
  [[ -z "$file" ]] && continue
  case "$file" in
    ../*|*/../*|*/..|/*|"app/(site)/"*|public/*|components/home*|components/site-header.tsx|components/PublicShell.tsx)
      echo "STOPPED: $file would change the public site. Nothing was changed."; exit 1;;
  esac
  [[ -f "$WORK/$file" ]] || { echo "STOPPED: $file is missing from the branch. Nothing was changed."; exit 1; }
done < "$LIST"

if ! cmp -s "$WORK/package-lock.json" "$APP/package-lock.json"; then
  echo "STOPPED: this branch changes the installed packages, which needs a different update. Nothing was changed."; exit 1
fi

echo "==> Copying $(grep -c . "$LIST") admin files (public pages and design are left alone)"
while IFS= read -r file; do
  [[ -z "$file" ]] && continue
  mkdir -p "$APP/$(dirname "$file")"
  cp -a "$WORK/$file" "$APP/$file"
done < "$LIST"

echo "==> Updating the staging database"
# shellcheck disable=SC1090
# The CloudLinux activate script reads variables that may be unset, so relax -u while it runs.
set +u
source "$VENV"
set -u
cd "$APP"
export NODE_OPTIONS='--no-network-family-autoselection --dns-result-order=ipv4first'
if ! npm run db:migrate > "$WORK/migrate.log" 2>&1; then
  echo "--- database update output ---"
  tail -25 "$WORK/migrate.log"
  echo "STOPPED: the staging database update failed (output above). Staging still shows its previous build."
  exit 1
fi
tail -3 "$WORK/migrate.log"

echo "==> Building (takes a few minutes)"
SITE_URL=https://staging.getmaintenance.co.za npm run build

mkdir -p tmp && touch tmp/restart.txt
echo "STAGING_DONE $BRANCH $(date '+%H:%M')"
