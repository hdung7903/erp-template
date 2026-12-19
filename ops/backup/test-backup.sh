#!/usr/bin/env bash
# Proves dump + retention + restore against a throwaway postgres container. Needs docker.
set -euo pipefail
cd "$(dirname "$0")"
IMG=postgres:17-alpine
NAME=erp-backup-test-$$
VOL=$(mktemp -d)
cleanup() { docker rm -f "$NAME" >/dev/null 2>&1 || true; rm -rf "$VOL"; }
trap cleanup EXIT
chmod 777 "$VOL"

docker run -d --name "$NAME" -e POSTGRES_PASSWORD=pw -e POSTGRES_DB=erp "$IMG" >/dev/null
for _ in $(seq 60); do docker exec "$NAME" pg_isready -U postgres -d erp >/dev/null 2>&1 && break; sleep 1; done
sleep 2
psql() { docker exec -i "$NAME" psql -U postgres -d erp -v ON_ERROR_STOP=1 -Atq "$@"; }
psql -c "create table t(id int primary key, v text); insert into t values (1,'a'),(2,'b'),(3,'c');"

# Run backup.sh in the same image on the container's network, 9 times with keep=7.
for i in $(seq 9); do
  docker run --rm --network "container:$NAME" -e PGHOST=localhost -e PGUSER=postgres -e PGPASSWORD=pw \
    -e PGDATABASE=erp -e BACKUP_KEEP=7 -v "$VOL:/backups" -v "$PWD/backup.sh:/backup.sh:ro" \
    "$IMG" sh /backup.sh once >/dev/null
  sleep 1.1   # distinct timestamps
done
count=$(ls "$VOL"/erp-*.dump | wc -l)
[ "$count" -eq 7 ] || { echo "FAIL: expected 7 dumps after retention, got $count"; exit 1; }

# Destroy data, restore newest dump, verify.
psql -c "drop table t;"
latest=$(ls "$VOL"/erp-*.dump | sort | tail -n1)
docker run --rm --network "container:$NAME" -e PGHOST=localhost -e PGUSER=postgres -e PGPASSWORD=pw \
  -e PGDATABASE=erp -v "$VOL:/backups:ro" -v "$PWD/restore.sh:/restore.sh:ro" \
  "$IMG" sh /restore.sh "/backups/$(basename "$latest")"
rows=$(psql -c "select count(*) from t;")
[ "$rows" = "3" ] || { echo "FAIL: expected 3 rows after restore, got $rows"; exit 1; }
echo "PASS: dump, retention (7 kept), restore verified"
