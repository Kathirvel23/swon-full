#!/usr/bin/env bash
# Nightly KYC document backup (added 2026-10-30).
#
# Why: identity photos live only on this VPS disk (/var/www/swon/Backend/uploads).
# There is no object storage yet, so a disk failure or a bad delete loses every
# customer's ID document. This keeps 14 daily tarballs on the same host, which
# protects against accidental deletion and application bugs (not against losing
# the machine — that still needs an off-box copy).
set -euo pipefail

SRC="/var/www/swon/Backend/uploads"
DEST="/root/backups/uploads"
KEEP_DAYS=14
STAMP="$(date +%Y-%m-%d)"

mkdir -p "$DEST"

if [ ! -d "$SRC" ]; then
  echo "$(date -Is) uploads dir missing, nothing to do"
  exit 0
fi

OUT="$DEST/uploads-$STAMP.tgz"
if [ -f "$OUT" ]; then
  echo "$(date -Is) today's archive already exists: $OUT"
else
  tar -czf "$OUT.tmp" -C "$(dirname "$SRC")" "$(basename "$SRC")"
  mv "$OUT.tmp" "$OUT"
  chmod 600 "$OUT"
  echo "$(date -Is) wrote $OUT ($(du -h "$OUT" | cut -f1))"
fi

# Retention
find "$DEST" -name 'uploads-*.tgz' -type f -mtime +"$KEEP_DAYS" -delete
echo "$(date -Is) kept $(find "$DEST" -name 'uploads-*.tgz' -type f | wc -l) archive(s)"
