# Monitoring (optional): Prometheus + Grafana

Nothing here is enabled by default. A plain `docker compose up` behaves exactly as before.

## How it stays private

`/api/v1/actuator/prometheus` is never made public. The backend serves actuator on a **separate
management port** (`MANAGEMENT_SERVER_PORT`, e.g. `8081`) that compose only `expose`s inside the compose
network and never publishes (not in `docker-compose.override.yml`, not in Coolify domains).

Caveat: the management port is **unauthenticated and reachable from every container on the same Docker
network**. The real protection is that the port is never published to the host or routed by a proxy, not network
isolation inside compose. Do not attach untrusted containers to the compose network.

- Main port (8080): unchanged rules. `health`/`info` public, everything else under `/api/v1/actuator/**` ADMIN only.
  With a management port set, actuator is not served on the main port at all. If it is exposed on the main
  port (no management port), `prometheus` still returns 401/403 without an ADMIN token
  (`PrometheusEndpointSecurityTest`, `PrometheusMainPortWithManagementPortTest`).
- Management port: `SecurityConfig` permits only `/api/v1/actuator/**` and only when the request arrives on
  that connector's local port. Other paths still need authentication.
- The demo site's public port (frontend / reverse proxy to 8080) therefore never exposes metrics. Do not
  add a proxy route or `ports:` entry for the management port.
- Prometheus and Grafana publish on `127.0.0.1` only. Use an SSH tunnel or an authenticated reverse proxy
  for remote access, and set `GRAFANA_ADMIN_PASSWORD`.

## Enable

In `.env`:

```
MANAGEMENT_SERVER_PORT=8081
MANAGEMENT_ENDPOINTS_WEB_EXPOSURE_INCLUDE=health,info,prometheus
GRAFANA_ADMIN_PASSWORD=<strong password>
# optional: PROMETHEUS_PORT=9090 GRAFANA_PORT=3001 PROMETHEUS_RETENTION=15d
```

```bash
docker compose --profile monitoring up -d --build backend prometheus grafana
```

Open Grafana at http://localhost:3001 (user `admin`), folder ERP, dashboard "ERP Backend".
Prometheus: http://localhost:9090/targets (job `erp-backend` should be UP).

Note: with a management port set, `/api/v1/actuator/health` moves to that port too. If a platform health check
(for example Coolify) probes the main port's health endpoint, leave monitoring off there or point the check at
`:8081`.

## Contents (`ops/monitoring/`)

- `prometheus.yml`: scrapes `backend:8081/api/v1/actuator/prometheus` every 15s.
- `grafana/provisioning/datasources/prometheus.yml`: Prometheus datasource (uid `prometheus`).
- `grafana/provisioning/dashboards/dashboards.yml` + `grafana/dashboards/erp-backend.json`: JVM heap/non-heap,
  GC, threads, HTTP rate / p95 latency / 5xx by URI, Hikari pool, DB and Redis up (`erp_dependency_up`, probed
  in the background every 15s by `DependencyUpMetrics`), process uptime and CPU.

Images are pinned: `prom/prometheus:v3.5.0`, `grafana/grafana:12.1.0`. HTTP latency histograms
(`management.metrics.distribution.percentiles-histogram.http.server.requests`) are always recorded in memory
but only visible when prometheus is exposed.

## Disable / clean up

```bash
docker compose --profile monitoring stop prometheus grafana
docker compose --profile monitoring rm -f prometheus grafana   # volumes prometheus_data, grafana_data keep history
```
Then remove the two variables from `.env` and redeploy the backend.
