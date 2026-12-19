#!/bin/sh
# Restore a dump produced by backup.sh into the database named by PGDATABASE (default erp).
# Usage: restore.sh /backups/erp-20260101T000000Z.dump
# Env: PGHOST PGPORT PGUSER PGPASSWORD PGDATABASE. Existing objects are dropped (--clean --if-exists).
# Stop the backend first so nothing writes during the restore.
set -eu
[ $# -eq 1 ] && [ -f "$1" ] || { echo "usage: $0 <dump-file>" >&2; exit 2; }
pg_restore --clean --if-exists --no-owner --exit-on-error --dbname="${PGDATABASE:-erp}" "$1"
echo "restore ok: $1"
