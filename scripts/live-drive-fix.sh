#!/usr/bin/env bash
# One-time update: puts only the Google Drive connection fix on the live app.
# Builds in a separate folder, swaps it in, checks the site and puts the old version back if a check fails.
# No database, design or package changes. Give the commit to install as the first argument.
# Run it so that a closed terminal does not stop it:
#   nohup bash ~/live-drive-fix.sh COMMIT > ~/live-drive-fix.log 2>&1 &
set -Eeuo pipefail

SHA="${1:?Give the full commit id}"
[[ "$SHA" =~ ^[0-9a-f]{40}$ ]] || { echo "STOPPED: that is not a full commit id."; exit 1; }
APP="$HOME/domains/nextgen.getmaintenance.co.za/ngms-app"
VENV="$HOME/nodevenv/domains/nextgen.getmaintenance.co.za/ngms-app/22/bin/activate"
SITE="https://www.nextgensolarmaintenance.co.za"
RAW="https://raw.githubusercontent.com/infonextgensolution1-cloud/ultracode-2027/$SHA"
STAMP="$(date +%Y%m%d-%H%M%S)"
WORK="$HOME/builds/drive-fix-$STAMP"
BACK="$HOME/backups/live-before-drive-fix-$STAMP"
LOCK="$APP/tmp/deploy.lock"
ROUTE='app/api/admin/[...path]/route.ts'
FILES=(server.cjs "$ROUTE" components/FilesClient.tsx lib/server/drive.ts)

# The result is also left as an empty file whose name can be read from the file list.
finish() { rm -f "$HOME"/drive-fix-result.*; touch "$HOME/drive-fix-result.$1"; echo "RESULT: $1"; }
stop() { echo "STOPPED: $1 The live site was not changed."; finish "STOPPED-$2"; trap - ERR; exit 1; }
trap 'stop "The update was interrupted." interrupted' HUP INT TERM
trap 'echo "STOPPED at line $LINENO. The live site was not changed."; finish "STOPPED-line-$LINENO"' ERR
code() { curl -s -o /dev/null -m 30 -w '%{http_code}' "$1" || true; }
robots() { curl -s -m 30 "$SITE/robots.txt" | sha256sum; }
# A signed-out visitor to an admin page is sent to the login page, so 307 is the healthy answer there.
site_ok() { [[ "$(code "$SITE/")" == 200 && "$(code "$SITE/login")" == 200 && "$(code "$SITE/admin/files")" == 307 && "$(code "$SITE/api/health")" == 200 && "$(robots)" == "$ROBOTS" ]]; }

echo "==> Checking the live app"
[[ -d "$APP/.next" && -d "$APP/node_modules" && -e "$VENV" ]] || stop "The live app folder is not as expected." folder
ROOT="$(sed -n 's/^PassengerAppRoot "\(.*\)"$/\1/p' "$HOME/domains/nextgensolarmaintenance.co.za/public_html/.htaccess" | head -1)"
[[ "$(readlink -f "$ROOT")" == "$(readlink -f "$APP")" ]] || stop "The website runs from a different folder." root
# The same lock the app's own deploy uses (lib/server/deploy.ts), so the two cannot run together.
mkdir -p "$APP/tmp"
( set -o noclobber; printf '{"pid":%s,"at":"%s"}' "$$" "$(date -u +%Y-%m-%dT%H:%M:%S.000Z)" > "$LOCK" ) 2>/dev/null \
  || stop "Another update is running. If none is, delete $LOCK and try again." lock
trap 'rm -f "$LOCK"' EXIT
[[ ! -e "$APP/lib/drive-errors.ts" ]] || stop "The fix is already there." already
# These are the exact files the fix was written for. Anything else must not be overwritten.
( cd "$APP" && sha256sum --quiet -c - ) <<'SUMS' || stop "The live files are not the version this fix was made for." files
6d9ed5631da3d96f2592867d19f8e84da46d462072b53117ada74e54c9e9db36  server.cjs
d595d36cbe378534e52c1a40a6a4aca265232098e9d80206ae823382eafdd959  app/api/admin/[...path]/route.ts
a38c0c1cf53f589519dce2722ecec38e63347afed9df7d488c4fdf70a3bf36ec  components/FilesClient.tsx
1c542a2bbe11205a1f05390a8e59daa5904be7af9138cb37468763b2695a857e  lib/server/drive.ts
SUMS
ROBOTS="$(robots)"
site_ok || stop "The live site does not answer normally right now." site

set +u
# shellcheck disable=SC1090
source "$VENV"
set -u
# Build with the live app's own settings, so pictures, web address and Google indexing stay the same.
SETTINGS="$(python3 - <<'PY'
import json, os, re, shlex
data = json.load(open(os.path.expanduser("~/.cl.selector/node-selector.json")))
def walk(node, trail):
    if not isinstance(node, dict):
        return
    if isinstance(node.get("env_vars"), dict) and trail.rstrip("/").endswith("nextgen.getmaintenance.co.za/ngms-app"):
        for key, value in node["env_vars"].items():
            if re.fullmatch(r"[A-Za-z_][A-Za-z0-9_]*", key) and key not in ("PATH", "HOME", "NODE_OPTIONS", "PORT"):
                print(f"export {key}={shlex.quote(str(value))}")
    for key, value in node.items():
        walk(value, str(key))
walk(data, "")
PY
)" || stop "The live app's settings could not be read." settings
eval "$SETTINGS"
[[ -n "${DB_HOST:-}" && -n "${DB_NAME:-}" && -n "${SITE_URL:-}" ]] || stop "The live app's settings are incomplete." settings

echo "==> Testing the connection from this server to Google"
probe() {
  node -e '
    if (process.argv[1] === "ipv4") { require("node:dns").setDefaultResultOrder("ipv4first"); require("node:net").setDefaultAutoSelectFamily(false); }
    fetch("https://oauth2.googleapis.com/token", { method: "POST", signal: AbortSignal.timeout(20000) })
      .then(() => console.log("ok"), e => console.log(String(e.cause?.code || e.name).replace(/[^A-Za-z0-9_-]/g, "")))
      .finally(() => process.exit(0));' "$1"
}
NOW="$(probe default)"; IPV4="$(probe ipv4)"
echo "    as the site does it now: $NOW, over IPv4 only: $IPV4"

echo "==> Building the update in $WORK (takes a few minutes, the site stays up)"
mkdir -p "$WORK" "$BACK"
tar -C "$APP" --exclude=./.next --exclude=./tmp --exclude=./ngms-feat-drive-files --exclude='./*.zip' -cf - . | tar -C "$WORK" -xf -
for file in lib/drive-errors.ts lib/server/drive.ts components/FilesClient.tsx server.cjs; do
  [[ "$file" == server.cjs && "$IPV4" != ok ]] && continue
  curl -fsSL -m 60 "$RAW/$file" -o "$WORK/$file"
done
# The live route file is older than the one on GitHub, so only its two Drive lines are changed.
python3 - "$WORK/$ROUTE" <<'PY'
import sys
path = sys.argv[1]
text = open(path, encoding="utf-8").read()
for old, new in (
    ('import { fileDocument } from "@/lib/server/drive-documents";',
     'import { driveErrorCode } from "@/lib/drive-errors";\nimport { fileDocument } from "@/lib/server/drive-documents";'),
    ('catch (error) { return done("drive_error=" + encodeURIComponent(error instanceof Error ? error.message : "failed")); }',
     'catch (error) { console.error("Google Drive connection failed", error); return done("drive_error=" + driveErrorCode(error)); }'),
):
    if text.count(old) != 1:
        sys.exit("The Drive lines were not found.")
    text = text.replace(old, new)
open(path, "w", encoding="utf-8").write(text)
PY
( cd "$WORK" && NODE_OPTIONS='--no-network-family-autoselection --dns-result-order=ipv4first' npm run build )
[[ -s "$WORK/.next/BUILD_ID" ]] || stop "The build is incomplete." build
if [[ -d "$APP/.next/cache/images" ]]; then mkdir -p "$WORK/.next/cache"; cp -a "$APP/.next/cache/images" "$WORK/.next/cache/"; fi

echo "==> Backing up to $BACK and switching over"
( cd "$APP" && cp -a --parents "${FILES[@]}" "$BACK/" )
restore() {
  trap - ERR; trap '' HUP INT TERM; set +e
  echo "==> Putting the previous version back"
  if [[ -d "$BACK/.next" ]]; then rm -rf "${APP:?}/.next"; mv "$BACK/.next" "$APP/.next"; fi
  ( cd "$BACK" && cp -a --parents "${FILES[@]}" "$APP/" ); rm -f "${APP:?}/lib/drive-errors.ts"
  mkdir -p "$APP/tmp"; touch "$APP/tmp/restart.txt"; sleep 15
  if site_ok; then finish "ROLLED-BACK-site-ok"; else finish "ROLLED-BACK-check-site"; fi
  exit 1
}
trap restore ERR HUP INT TERM
mv "$APP/.next" "$BACK/.next"
mv "$WORK/.next" "$APP/.next"
for file in "${FILES[@]}" lib/drive-errors.ts; do cp "$WORK/$file" "$APP/$file"; done
mkdir -p "$APP/tmp"; touch "$APP/tmp/restart.txt"

echo "==> Checking the live site"
sleep 10
GOOD=0
for _ in 1 2 3 4 5 6 7 8; do if site_ok; then GOOD=$((GOOD + 1)); else GOOD=0; fi; [[ $GOOD -ge 3 ]] && break; sleep 5; done
[[ $GOOD -ge 3 ]] || restore
trap - ERR HUP INT TERM
rm -rf "${WORK:?}"
finish "LIVE.google-now-$NOW.google-ipv4-$IPV4"
