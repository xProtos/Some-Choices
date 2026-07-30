# Go Full-Stack

**Gin + GORM + JWT + HTMX (server-rendered) + PostgreSQL**, with an optional
**Prometheus + Grafana** monitoring profile. Ships as a ~10 MB static-binary
image.

```
api/          complete working Go app (notes demo: HTMX UI, JWT API, /metrics)
monitoring/   prometheus scrape config + grafana datasource (auto-provisioned)
```

## Quickstart

```bash
cp .env.example .env         # set POSTGRES_PASSWORD, JWT_SECRET
docker compose up -d --build # api + postgres
# optional observability:
docker compose --profile monitoring up -d   # + prometheus + grafana
```

Open the app → you get a working HTMX notes page (no JS build step at all).

## What the demo shows (replace with your app, keep the wiring)

- **GORM auto-migration** + connection retry on boot
- **`/health`** (DB-checked) — used by the container healthcheck
- **`/metrics`** — Prometheus counters, already scraped by the monitoring profile
- **`/api/*` JWT-protected** routes (HS256 Bearer tokens)
- **HTMX frontend** rendered from `html/template` — the "no-Node" path

## Tips & tricks

- **Generate a test JWT** quickly:
  ```bash
  docker compose exec api sh -c 'echo use jwt.io with your JWT_SECRET'
  # or from any machine: jwt.io → HS256 → paste JWT_SECRET → {"sub":"me"}
  ```
- **Framework swaps**: Gin → Fiber/Echo/Chi is mostly `main.go` surgery; the
  Dockerfile doesn't care. Same for GORM → sqlx/Ent.
- **Vue/React instead of HTMX?** Take the `frontend/` container from
  `stack-vue-fullstack` and point it at this API.
- **Grafana first login**: `GRAFANA_USER`/`GRAFANA_PASSWORD` from `.env`; the
  Prometheus datasource is pre-provisioned — go straight to Explore and query
  `http_requests_total`.
- **Binary size**: already `-trimpath -ldflags="-s -w"`. Want smaller? Swap
  `alpine` for `gcr.io/distroless/static` (lose wget healthcheck → use an
  exec-form Go healthcheck instead).
- **go.sum**: first build runs `go mod tidy` inside Docker. For fully
  reproducible builds, run `go mod tidy` locally once and commit go.sum.

## Troubleshooting

| Symptom | Fix |
|---------|-----|
| api unhealthy at boot | Postgres still initializing; the retry loop + gated depends_on cover it — check `docker compose logs api` if it persists |
| /metrics empty in Grafana | Hit the app a few times; counters only appear after first increment |
| sslmode errors | Managed/external Postgres usually needs `?sslmode=require` in DATABASE_URL |
