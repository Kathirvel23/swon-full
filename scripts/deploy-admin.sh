#!/usr/bin/env bash
# =============================================================================
# SWON — deploy the Admin console (admin.swon.in)
# =============================================================================
# WHY THIS EXISTS
#   The Vite build prints public/config.js verbatim into dist/, so a plain
#   dist upload replaces the live config.js (the file that carries the admin
#   phone) with the empty placeholder. The console then boots with
#   "Console is not configured (missing VITE_ADMIN_PHONE)".
#   This script always restores the real value after the upload and proves it.
#
# USAGE   bash scripts/deploy-admin.sh [ssh-host]     (default 201.18.204.161)
# =============================================================================
set -euo pipefail

HOST="${1:-201.18.204.161}"
SITE_DIR="/var/www/swon/admin-site"
BACKEND_ENV="/var/www/swon/Backend/.env"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"

echo "== build =="
( cd "$ROOT/Admin" && npm ci --no-audit --no-fund >/dev/null 2>&1 || true; npm run build )
test -f "$ROOT/Admin/dist/index.html" || { echo "build produced no index.html"; exit 1; }

TMP="$(mktemp -d)"; trap 'rm -rf "$TMP"' EXIT
tar czf "$TMP/admin-site.tgz" -C "$ROOT/Admin/dist" .

echo "== upload =="
scp -q "$TMP/admin-site.tgz" "root@$HOST:/root/admin-site.tgz"

echo "== install + restore config.js =="
ssh -o BatchMode=yes "root@$HOST" "
  set -e
  cd /var/www/swon
  TS=\$(date +%Y%m%d_%H%M%S)
  mv admin-site admin-site.bak-\$TS
  mkdir admin-site
  tar xzf /root/admin-site.tgz -C admin-site
  # dist/config.js is the empty placeholder — write the live value back.
  PHONE=\$(grep '^ADMIN_PHONES=' '$BACKEND_ENV' | cut -d= -f2 | cut -d, -f1)
  printf 'window.__ADMIN_PHONE__ = \"%s\";\n' \"\$PHONE\" > admin-site/config.js
  chown -R www-data:www-data admin-site
  echo \"backup: admin-site.bak-\$TS\"
  node -e 'const s=require(\"fs\").readFileSync(\"admin-site/config.js\",\"utf8\"); if(!/\\+91\\d{10}/.test(s)) { console.error(\"config.js phone MISSING\"); process.exit(1); } console.log(\"config.js phone ok, ends \"+s.match(/\\+91\\d{10}/)[0].slice(-4));'
  grep -q '/config.js' admin-site/index.html || { echo 'index.html lost the config.js tag'; exit 1; }
  grep -o 'index-[A-Za-z0-9_-]*\\.js' admin-site/index.html
"

echo "== prove =="
code=$(curl -s -o /dev/null -w '%{http_code}' https://admin.swon.in/)
echo "admin.swon.in => $code (401 = basic gate up, which is expected)"
curl -s -o /dev/null -w 'api health => %{http_code}\n' https://api.swon.in/api/v1/health
echo "done — hard-refresh the console (Ctrl+Shift+R)."
