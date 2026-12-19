#!/bin/sh
# Postgres backup: pg_dump (custom format) into $BACKUP_DIR with retention.
# Usage: backup.sh once   -> one dump, prune, exit
#        backup.sh loop   -> dump every BACKUP_INTERVAL_SECONDS (default 86400), forever
# Env: PGHOST PGPORT PGUSER PGPASSWORD PGDATABASE, BACKUP_DIR (/backups), BACKUP_KEEP (7)
set -eu

BACKUP_DIR="${BACKUP_DIR:-/backups}"
BACKUP_KEEP="${BACKUP_KEEP:-7}"
INTERVAL="${BACKUP_INTERVAL_SECONDS:-86400}"
DB="${PGDATABASE:-erp}"

run_once() {
  mkdir -p "$BACKUP_DIR"
  ts="$(date -u +%Y%m%dT%H%M%SZ)"
  tmp="$BACKUP_DIR/.${DB}-${ts}.dump.partial"
  out="$BACKUP_DIR/${DB}-${ts}.dump"
  # Write to a temp name first so a failed dump never counts as a backup.
  if ! pg_dump --format=custom --no-owner --dbname="$DB" --file="$tmp"; then
    rm -f "$tmp"; echo "backup FAILED" >&2; return 1
  fi
  mv "$tmp" "$out"
  echo "backup ok: $out ($(wc -c < "$out") bytes)"
  # Retention: keep newest BACKUP_KEEP dumps (names sort chronologically).
  ls -1 "$BACKUP_DIR"/${DB}-*.dump 2>/dev/null | sort -r | tail -n +"$((BACKUP_KEEP + 1))" | while read -r f; do
    echo "prune: $f"; rm -f "$f"
  done
}

case "${1:-loop}" in
  once) run_once ;;
  loop) while true; do run_once || true; sleep "$INTERVAL"; done ;;
  *) echo "usage: $0 once|loop" >&2; exit 2 ;;
esac
