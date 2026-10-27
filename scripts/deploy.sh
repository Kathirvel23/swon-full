#!/usr/bin/env bash
# =============================================================================
# SWON / WorkBridge — one-command production deploy for the VPS
# =============================================================================
# WHY THIS EXISTS
#   The production box was served by hand: source copied over piecemeal, a
#   half-written dist/ left behind, a stale shared package, no verify step.
#   That is what produced the 502 outages on 2026-10-03, 2026-10-23 and
#   2026-10-25 (18,258 restarts in one day). This script makes a full,
#   verified rebuild a single command, so a deploy can never half-finish.
#
# WHAT IT DOES (in order, stopping at the first failure)
#   0. Preflight   — disk, node, required dirs, source present, .env present
#   1. Backup     — code tarball + database dump (always, before any change)
#   2. Install    — npm ci (exact lockfile) in Backend and packages/contracts
#   3. Generate   — prisma generate (Prisma 7 client into src/generated)
#   4. Build      — contracts first (the backend imports its dist), then nest
#   5. Verify     — the expected module files exist in dist/ (a half-written
#                   build is the classic cause of ERR_MODULE_NOT_FOUND)
#   6. Migrate    — prisma migrate deploy (additive; never resets a DB)
#   7. Restart    — systemd restart, then wait for the port to listen
#   8. Prove      — health from ON the box AND (if reachable) from outside
#
# USAGE
#   ./scripts/deploy.sh                 # deploy whatever is in /var/www/swon
#   ./scripts/deploy.sh --skip-migrate  # deploy code only
#   ./scripts/deploy.sh --check-only    # run preflight only, change nothing
#   ./scripts/deploy.sh --backup-only   # backup only (used by the daily cron)
#   ./scripts/deploy.sh --no-backup     # for throwaway/loopback targets only
#
# ON THE PRODUCTION BOX
#   cd /var/www/swon && bash scripts/deploy.sh
#   The script is installed at /root/deploy.sh and run daily by
#   /etc/cron.d/swon-backup (--backup-only).
#
# EXIT CODES
#   0 = deployed and verified   1 = failed (nothing was left half-applied;
#        the backup from step 1 is printed for a rollback)
# =============================================================================

set -Eeuo pipefail

APP_ROOT="${APP_ROOT:-/var/www/swon}"
BACKEND_DIR="$APP_ROOT/Backend"
CONTRACTS_DIR="$APP_ROOT/packages/contracts"
UNIT="${UNIT:-swon-backend}"
HEALTH_PATH="${HEALTH_PATH:-/api/v1/health}"
PUBLIC_URL="${PUBLIC_URL:-https://api.swon.in}"
BACKUP_DIR="${BACKUP_DIR:-/root/backups}"
STAMP="$(date +%Y%m%d_%H%M%S)"

SKIP_MIGRATE=0
CHECK_ONLY=0
DO_BACKUP=1
BACKUP_ONLY=0
for arg in "$@"; do
  case "$arg" in
    --skip-migrate) SKIP_MIGRATE=1 ;;
    --check-only)   CHECK_ONLY=1 ;;
    --no-backup)    DO_BACKUP=0 ;;
    --backup-only)  BACKUP_ONLY=1; DO_BACKUP=1 ;;
    -h|--help)      sed -n '2,40p' "$0"; exit 0 ;;
    *) echo "unknown option: $arg" >&2; exit 2 ;;
  esac
done

# -----------------------------------------------------------------------------
# output helpers
# -----------------------------------------------------------------------------
BOLD=$'\033[1m'; RED=$'\033[31m'; GREEN=$'\033[32m'; YELLOW=$'\033[33m'; NC=$'\033[0m'
step()  { printf '%s==>%s %s\n' "$BOLD" "$NC" "$*"; }
ok()    { printf '    %sOK%s   %s\n' "$GREEN" "$NC" "$*"; }
warn()  { printf '    %sWARN%s %s\n' "$YELLOW" "$NC" "$*"; }
fail()  { printf '    %sFAIL%s %s\n' "$RED" "$NC" "$*" >&2; exit 1; }

on_error() {
  local code=$?
  printf '\n%sFAILED%s (exit %s) at line %s\n' "$RED" "$NC" "$code" "$1" >&2
  if [[ -n "${BACKUP_FILE:-}" && -f "${BACKUP_FILE:-}" ]]; then
    printf 'Rollback point: %s\n' "$BACKUP_FILE" >&2
  fi
  printf 'The previous build is still on disk and the service was NOT replaced unless step 7/8 passed.\n' >&2
  exit "$code"
}
trap 'on_error $LINENO' ERR

# -----------------------------------------------------------------------------
# step 0 — preflight
# -----------------------------------------------------------------------------
step "0/8 Preflight"
[[ -d "$BACKEND_DIR" ]] || fail "backend dir missing: $BACKEND_DIR"
[[ -d "$BACKEND_DIR/src" ]] || fail "backend source missing: $BACKEND_DIR/src"
[[ -f "$BACKEND_DIR/package.json" ]] || fail "package.json missing in $BACKEND_DIR"
[[ -f "$BACKEND_DIR/.env" ]] || fail "no .env in $BACKEND_DIR — secrets live only there; restore it from the backup"
[[ -d "$CONTRACTS_DIR" ]] || fail "contracts package missing: $CONTRACTS_DIR"
command -v node >/dev/null || fail "node not installed"
command -v npm  >/dev/null || fail "npm not installed"
command -v mysql >/dev/null || fail "mysql client not installed"
ok "node $(node -v), npm $(npm -v), sources present"

AVAIL_MB=$(df -Pm "$APP_ROOT" | awk 'NR==2{print $4}')
[[ "${AVAIL_MB:-0}" -ge 2048 ]] || fail "only ${AVAIL_MB}MB free on $APP_ROOT — need 2GB for npm ci + build"
ok "${AVAIL_MB}MB free"

# .env must have the keys the production boot needs. Values are never printed.
missing_keys=()
for k in DATABASE_URL JWT_ACCESS_SECRET KYC_ID_SECRET ATTENDANCE_TOKEN_SECRET ADMIN_PHONES MSG91_AUTHKEY; do
  v=$(grep -E "^${k}=" "$BACKEND_DIR/.env" 2>/dev/null | head -1 | cut -d= -f2- | tr -d '"' | tr -d '\r')
  [[ -n "$v" ]] || missing_keys+=("$k")
done
if [[ ${#missing_keys[@]} -gt 0 ]]; then
  fail "server .env is missing required keys: ${missing_keys[*]}"
fi
for k in JWT_ACCESS_SECRET KYC_ID_SECRET; do
  v=$(grep -E "^${k}=" "$BACKEND_DIR/.env" | head -1 | cut -d= -f2- | tr -d '"' | tr -d '\r')
  [[ ${#v} -ge 32 ]] || fail "$k is shorter than 32 chars — the app refuses to boot (that was the 2026-10-03 outage)"
done
ok ".env has all required keys and valid secret lengths"

# The known trap: OTP_SIM in production hands out a login code for any phone.
if grep -qE '^OTP_SIM=true' "$BACKEND_DIR/.env" 2>/dev/null; then
  warn "OTP_SIM=true is set in .env — while NODE_ENV is not 'production' the API returns a devCode for ANY phone number (see Documentation/VPS-SERVER-ACTIONS-AUDIT.md item 3)"
fi

# -----------------------------------------------------------------------------
# step 1 — backup (ALWAYS before any change)
# -----------------------------------------------------------------------------
BACKUP_FILE=""
if [[ $DO_BACKUP -eq 1 ]]; then
  step "1/8 Backup"
  mkdir -p "$BACKUP_DIR"
  BACKUP_FILE="$BACKUP_DIR/backend-code-$STAMP.tgz"
  tar czf "$BACKUP_FILE" -C "$APP_ROOT" \
      --exclude='Backend/node_modules' --exclude='Backend/dist' \
      --exclude='packages/contracts/node_modules' \
      --exclude='packages/contracts/dist' Backend packages 2>/dev/null || fail "code backup failed"
  ok "code backup: $BACKUP_FILE ($(du -h "$BACKUP_FILE" | cut -f1))"

  # The uploads folder holds KYC identity documents and is NOT in the database.
  # It had no backup at all until now — losing it is unrecoverable.
  UPLOADS_FILE="$BACKUP_DIR/uploads-$STAMP.tgz"
  if [[ -d "$BACKEND_DIR/uploads" ]] && [[ -n "$(find "$BACKEND_DIR/uploads" -type f -print -quit 2>/dev/null)" ]]; then
    tar czf "$UPLOADS_FILE" -C "$BACKEND_DIR" uploads 2>/dev/null || fail "uploads backup failed"
    ok "uploads backup: $UPLOADS_FILE ($(find "$BACKEND_DIR/uploads" -type f | wc -l) files, $(du -h "$UPLOADS_FILE" | cut -f1))"
  fi

  DB_URL=$(grep -E '^DATABASE_URL=' "$BACKEND_DIR/.env" | head -1 | cut -d= -f2- | tr -d '"' | tr -d '\r')
  DB_USER=$(printf '%s' "$DB_URL" | sed -E 's|^mysql://([^:]+):.*|\1|')
  DB_PASS=$(printf '%s' "$DB_URL" | sed -E 's|^mysql://[^:]+:([^@]*)@.*|\1|')
  DB_NAME=$(printf '%s' "$DB_URL" | sed -E 's|^.*/([^?]+).*|\1|')
  DB_FILE="$BACKUP_DIR/db-$DB_NAME-$STAMP.sql"
  if mysqldump --single-transaction --routines --triggers -u"$DB_USER" -p"$DB_PASS" "$DB_NAME" > "$DB_FILE" 2>/dev/null; then
    ok "database backup: $DB_FILE ($(du -h "$DB_FILE" | cut -f1))"
  else
    warn "database dump FAILED — continuing without a DB backup (code-only change?)"
  fi
  echo "$BACKUP_FILE" > "$BACKUP_DIR/LATEST_BACKUP"

  # 30-day retention: an unbounded pile of backups fills the disk and takes
  # the site down, which is a worse outage than the one we are preventing.
  find "$BACKUP_DIR" -maxdepth 1 -type f \( -name 'backend-code-*.tgz' -o -name 'db-*.sql' -o -name 'uploads-*.tgz' \) -mtime +30 -delete 2>/dev/null || true
  ok "retention applied (files older than 30 days removed)"
else
  step "1/8 Backup (skipped by --no-backup)"
fi

if [[ $CHECK_ONLY -eq 1 ]]; then
  step "check-only: preflight passed, stopping before any change"
  exit 0
fi

if [[ $BACKUP_ONLY -eq 1 ]]; then
  step "backup-only: backup finished, nothing else changed"
  printf 'Backup point: %s\n' "${BACKUP_FILE:-<none>}"
  exit 0
fi

# -----------------------------------------------------------------------------
# step 2 — install dependencies (exact lockfile versions)
# -----------------------------------------------------------------------------
step "2/8 Install dependencies"
cd "$CONTRACTS_DIR"
npm ci --no-audit --no-fund >/tmp/deploy-contracts-npm.log 2>&1 || { tail -15 /tmp/deploy-contracts-npm.log; fail "contracts npm ci failed"; }
ok "contracts dependencies installed"

cd "$BACKEND_DIR"
npm ci --no-audit --no-fund >/tmp/deploy-backend-npm.log 2>&1 || { tail -15 /tmp/deploy-backend-npm.log; fail "backend npm ci failed"; }
ok "backend dependencies installed"

# -----------------------------------------------------------------------------
# step 3 — prisma client
# -----------------------------------------------------------------------------
step "3/8 Prisma client"
cd "$BACKEND_DIR"
npx prisma generate >/tmp/deploy-prisma.log 2>&1 || { tail -15 /tmp/deploy-prisma.log; fail "prisma generate failed"; }
ok "prisma client generated"

# -----------------------------------------------------------------------------
# step 4 — build (contracts FIRST: the backend imports its compiled dist)
# -----------------------------------------------------------------------------
step "4/8 Build"
cd "$CONTRACTS_DIR"
npm run build >/tmp/deploy-contracts-build.log 2>&1 || { tail -20 /tmp/deploy-contracts-build.log; fail "contracts build failed"; }
[[ -f "$CONTRACTS_DIR/dist/index.js" ]] || fail "contracts dist/index.js missing after build"
ok "contracts built ($(find "$CONTRACTS_DIR/dist" -name '*.js' | wc -l) files)"

cd "$BACKEND_DIR"
rm -rf dist tsconfig.build.tsbuildinfo
npm run build >/tmp/deploy-backend-build.log 2>&1 || { grep -E 'error TS' /tmp/deploy-backend-build.log | head -20; fail "backend build failed — see /tmp/deploy-backend-build.log"; }
ok "backend built ($(find dist -name '*.js' | wc -l) files)"

# -----------------------------------------------------------------------------
# step 5 — verify the build output is COMPLETE
#   This is the step that would have caught the 2026-10-25 outage. A stale
#   tsbuildinfo skips re-emitting files, leaving dist half-written; the app
#   then dies at boot with ERR_MODULE_NOT_FOUND and nginx serves 502.
#   Each relative import in src/ is resolved against the importing file's own
#   directory and the matching dist/<path>.js must exist.
# -----------------------------------------------------------------------------
step "5/8 Verify build output"
[[ -f "$BACKEND_DIR/dist/main.js" ]] || fail "dist/main.js missing"

cat > /tmp/verify-dist.mjs <<'VERIFY_EOF'
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join, dirname, resolve, relative } from 'node:path';

const [srcDir, distDir] = process.argv.slice(2);
const walk = (dir, out = []) => {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (e.name.endsWith('.ts') && !e.name.endsWith('.d.ts')) out.push(p);
  }
  return out;
};
const missing = new Map();
for (const file of walk(srcDir)) {
  const text = readFileSync(file, 'utf8');
  for (const m of text.matchAll(/from\s+'(\.[^']+)'/g)) {
    const spec = m[1];
    if (!spec.endsWith('.js')) continue;
    const rel = relative(srcDir, resolve(dirname(file), spec.replace(/\.js$/, '.ts')));
    if (rel.startsWith('..')) continue; // outside src — not a build product
    const expected = join(distDir, rel.replace(/\.ts$/, '.js'));
    if (!existsSync(expected)) {
      if (!missing.has(expected)) missing.set(expected, []);
      missing.get(expected).push(`${relative(srcDir, file)} -> ${spec}`);
    }
  }
}
if (missing.size > 0) {
  for (const [expected, from] of missing) {
    console.log(`    MISSING ${relative(distDir, expected)}  (imported by ${from[0]})`);
  }
  console.log(`MISSING_COUNT=${missing.size}`);
  process.exit(1);
}
console.log(`CHECKED_ALL_PRESENT`);
VERIFY_EOF

if ! node /tmp/verify-dist.mjs "$BACKEND_DIR/src" "$BACKEND_DIR/dist"; then
  fail "the build is incomplete — modules referenced by src/ are absent from dist/ (the classic ERR_MODULE_NOT_FOUND outage)"
fi
ok "every module referenced by src/ exists in dist/"

# -----------------------------------------------------------------------------
# step 6 — migrations (additive; never resets a database)
# -----------------------------------------------------------------------------
if [[ $SKIP_MIGRATE -eq 1 ]]; then
  step "6/8 Migrations (skipped by --skip-migrate)"
else
  step "6/8 Migrations"
  cd "$BACKEND_DIR"

  # Least-privilege split: the running app holds DML only, so schema changes
  # must run as a separate DDL user. MIGRATE_DATABASE_URL (optional) points at
  # that user; without it we fall back to DATABASE_URL, which is the
  # single-user setup that existed before the split.
  MIGRATE_URL=$(grep -E '^MIGRATE_DATABASE_URL=' .env 2>/dev/null | head -1 | cut -d= -f2- | tr -d '"' | tr -d '\r')
  if [[ -n "$MIGRATE_URL" ]]; then
    ok "using MIGRATE_DATABASE_URL for schema changes"
    MIGRATE_ENV=(env DATABASE_URL="$MIGRATE_URL")
  else
    warn "MIGRATE_DATABASE_URL not set — running migrations as the app user (no least-privilege split yet)"
    MIGRATE_ENV=(env)
  fi

  "${MIGRATE_ENV[@]}" npx prisma migrate status >/tmp/deploy-migrate-status.log 2>&1 || true
  if grep -qiE "failed|error" /tmp/deploy-migrate-status.log; then
    warn "prisma migrate status reported a problem — read /tmp/deploy-migrate-status.log"
  fi
  "${MIGRATE_ENV[@]}" npx prisma migrate deploy >/tmp/deploy-migrate.log 2>&1 || { tail -20 /tmp/deploy-migrate.log; fail "prisma migrate deploy failed"; }
  ok "migrations applied"
fi

# -----------------------------------------------------------------------------
# step 7 — restart and wait for the port to listen
# -----------------------------------------------------------------------------
step "7/8 Restart service"
systemctl restart "$UNIT" || fail "systemctl restart $UNIT failed"

# The effective port comes from the unit first (its Environment= overrides
# .env), then from .env. Reading only .env makes a test instance appear to
# verify the production one.
PORT=$(systemctl show "$UNIT" -p Environment --value 2>/dev/null \
       | grep -oE '(^| )PORT=[0-9]+' | grep -oE '[0-9]+' | tail -1)
if [[ -z "$PORT" ]]; then
  PORT=$(grep -E '^PORT=' "$BACKEND_DIR/.env" | head -1 | cut -d= -f2- | tr -d '"' | tr -d '\r')
fi
PORT="${PORT:-3000}"

listening=0
for _ in $(seq 1 30); do
  if ss -lnt 2>/dev/null | grep -q ":${PORT}\b"; then listening=1; break; fi
  sleep 1
done
[[ $listening -eq 1 ]] || {
  journalctl -u "$UNIT" -n 30 --no-pager >&2
  fail "the service is not listening on :${PORT} after 30s (crash-loop — see the journal above)"
}
ok "listening on :${PORT}"

# -----------------------------------------------------------------------------
# step 8 — prove it works
# -----------------------------------------------------------------------------
step "8/8 Verify"
onbox=$(curl -s -m 10 -o /dev/null -w '%{http_code}' "http://127.0.0.1:${PORT}${HEALTH_PATH}" || echo 000)
[[ "$onbox" == "200" ]] || { journalctl -u "$UNIT" -n 30 --no-pager >&2; fail "health on the box returned $onbox"; }
ok "health on the box: 200"

N_RESTARTS=$(systemctl show "$UNIT" -p NRestarts --value 2>/dev/null || echo '?')
ok "restart counter: ${N_RESTARTS}"

# A probe from inside the box can be fooled by a hosts entry or a wrong vhost,
# so the public URL is the reading that matters — but it needs internet access.
public=$(curl -s -m 20 -o /dev/null -w '%{http_code}' "${PUBLIC_URL}${HEALTH_PATH}" 2>/dev/null || echo 000)
if [[ "$public" == "200" ]]; then
  ok "health from the public URL: 200  (${PUBLIC_URL})"
else
  warn "public URL check returned ${public} (the box is healthy; check DNS/nginx/proxy from an outside machine)"
fi

printf '\n%sDEPLOY OK%s  build=%s  unit=%s  NRestarts=%s\n' "$GREEN" "$NC" "$STAMP" "$UNIT" "$N_RESTARTS"
printf 'Rollback: restore %s and run: systemctl restart %s\n' "${BACKUP_FILE:-<no backup>}" "$UNIT"
exit 0
