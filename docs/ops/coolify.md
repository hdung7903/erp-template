# Operations: backups and Coolify setup

## 1. Postgres backups

### Docker Compose (self-hosted, local)

```bash
docker compose --profile backup up -d db-backup
```

The `db-backup` service (`postgres:17-alpine`, script `ops/backup/backup.sh`) runs `pg_dump --format=custom`
every `BACKUP_INTERVAL_SECONDS` (default 86400) into the `db_backups` volume and keeps the newest
`BACKUP_KEEP` (default 7) dumps. Dumps are written to a temp name and renamed only on success.

List and copy dumps out:

```bash
docker compose run --rm --no-deps --entrypoint ls db-backup -l /backups
docker cp hdung7903-db-backup:/backups/erp-<timestamp>.dump ./
```

Back up the volume off-host too (a volume on the same disk does not survive disk loss).

### Restore

1. Stop writers: `docker compose stop backend`.
2. Restore (drops and recreates objects in the target database):

```bash
docker compose run --rm --no-deps --entrypoint sh \
  -e PGHOST=db -v "$PWD/ops/backup:/ops:ro" db-backup /ops/restore.sh /backups/erp-<timestamp>.dump
```

3. Start the backend: `docker compose start backend` (Flyway sees the restored schema history).

### Test

`./ops/backup/test-backup.sh` starts a throwaway Postgres container, takes 9 backups (checks only 7 remain),
drops a table, restores the newest dump and verifies the rows. Requires Docker only.

### Coolify equivalent

Coolify manages the database itself, so use its built-in scheduled backups instead of the compose profile
(do not enable the `backup` profile there):

1. Add the Postgres as a Coolify database resource (or, for the compose-defined `db`, use the resource's
   *Scheduled Backups* tab where available).
2. *Scheduled Backups* > add schedule (cron, e.g. `0 3 * * *`), set retention (7 daily locally; more on S3).
3. *S3 Storages*: add an S3-compatible bucket (Backblaze B2, R2, MinIO, AWS) and select it on the schedule so
   dumps are stored off-host. Use a bucket-scoped key.
4. Trigger a manual backup once and download it; restore it into a scratch Postgres to verify (same
   `pg_restore --clean --if-exists --no-owner` as above).

## 2. Coolify environment checklist (owner action)

| Variable | Value | Notes |
| :--- | :--- | :--- |
| `POSTGRES_PASSWORD` | strong random | required by compose |
| `APP_JWT_SECRET` | `openssl rand -base64 32` | required; never reuse across environments |
| `APP_CORS_ALLOWED_ORIGINS` (`APP_CORS`) | the public frontend origin, e.g. `https://app.example.com` | no trailing slash, no wildcard |
| `APP_LOGIN_URL` | same frontend origin | |
| `NEXT_PUBLIC_API_URL` | public API origin | build arg, set before build |
| `APP_BOOTSTRAP_ADMIN_EMAIL` / `APP_BOOTSTRAP_ADMIN_PASSWORD` | set on first non-demo deploy, then remove | creates the first ADMIN only when no ACTIVE admin exists; password change forced at first login; password is never logged. Needed because migrations V29/V30 disable the seeded `*@hdung7903.id.vn` accounts (also those whose password was changed or re-encoded) unless `APP_DEMO_ENABLED=true` |
| `APP_DEMO_ENABLED` | `true` for the portfolio demo, else `false` | seeds demo data and accounts |
| `APP_DEMO_RESET_DATA` | `true` only on the public demo | periodically resets data; never on real data |
| `APP_DEMO_LOCKDOWN` | `true` on the public demo | restricts destructive actions; read by the backend (`app.demo.lockdown`, see ADR-0009) |
| `SPRING_MAIL_*`, `APP_MAIL_ENABLED` | leave unset / `false` | no SMTP needed in demo |
| `APP_RATE_LIMIT_TRUSTED_PROXY_HOPS` | `1` (set by `docker-compose.yml`; code default is `0`) | number of trusted reverse proxies in front of the backend; see below |
| `GITHUB_WEBHOOK_SECRET` | `openssl rand -hex 32` | only if the GitHub integration is used |

After saving, redeploy and check `/api/v1/actuator/health`.

### Client IP and trusted proxy hops

The client IP (used by the auth rate limiter and the timekeeping office-IP check) comes from one component,
`ClientIpResolver`. `X-Forwarded-For` is trusted only as far as `APP_RATE_LIMIT_TRUSTED_PROXY_HOPS`:

- `1` (default in the prod `docker-compose.yml`): one proxy (Traefik) appends the real client IP; the last entry is used. Entries further left are
  client-supplied and ignored.
- `0` (code default, safe when unproxied): ignore `X-Forwarded-For`, use the socket address. Use this if the backend port is reachable directly
  (otherwise anyone can forge their IP and bypass the rate limit).
- `N`: N proxies chained (e.g. Cloudflare then Traefik = `2`); the Nth entry from the right is used.
- If the header has fewer entries than hops, the socket address is used.

Spring's own forwarded-header handling is off (`server.forward-headers-strategy=none`) so there is a single trust rule.

## 3. Rotate the leaked SMTP password

An old SMTP password was exposed. Treat it as compromised:

1. At the mail provider, revoke/regenerate the SMTP password or app password (do not just edit the value in Coolify).
2. Remove `SPRING_MAIL_PASSWORD` (and `SPRING_MAIL_USERNAME`) from Coolify; the demo needs no SMTP. If email is
   needed later, set the new password only in Coolify's secret env, with `APP_MAIL_ENABLED=true`.
3. Check the provider's sent-mail log for abuse since the leak.
4. The old value remains in git history if it was ever committed; rotation (step 1) is what protects you.
   Rewriting history is optional and does not replace rotation.
5. Rotate `APP_JWT_SECRET` too if it was in the same leak (this logs everyone out).
