# Fullstack Polyglot Stack

**Next.js + Express + PHP (Apache) + Python (FastAPI) + MariaDB** — every app
on one network, all reaching the DB at `mariadb:3306`. Optional nginx +
certbot for standalone (non-Coolify) deployment.

## Two modes

**Coolify (default):** deploy as a Docker Compose resource, assign a domain
per service in the UI, do NOT start nginx/certbot — Traefik does SSL.

**Standalone VPS:**
```bash
docker compose --profile standalone up -d
```
brings up nginx (ports 80/443) + certbot auto-renewal. Edit
`nginx/conf.d/*.conf` for your domains first.

## Quickstart

1. `cp .env.example .env` — set the two MariaDB passwords + JWT_SECRET.
2. Replace the sample apps (`nextjs/`, `express/server.js`, `php/src/`,
   `python/main.py`) with yours — keep the `/health` endpoints.
3. `docker compose up -d --build`

## Notes & tips

- **Extra databases on first boot**: drop `.sql` files into `mariadb/initdb/`
  — they run once when the volume is created (see the included example).
- **MariaDB is intentionally unpublished** (no `ports:`). GUI access = SSH
  tunnel: `ssh -L 3306:localhost:3306 you@vps` + temporarily publish
  `127.0.0.1:3306:3306`.
- **The BFF pattern**: browsers only hit Next.js; `EXPRESS_API_URL` /
  `PYTHON_API_URL` are for Next.js *server-side* code on the internal network.
- **Python worker count**: tune `UVICORN_WORKERS` in `.env` (≈ CPU cores).
- **PHP OPcache**: production mode caches compiled code — restart the php
  container after code changes (`docker compose restart php`).
- **Rebuild a single service**: `docker compose up -d --build express`

## Troubleshooting

| Symptom | Fix |
|---------|-----|
| Service can't reach DB | Wait for mariadb healthy (~30 s first boot); check credentials match .env |
| certbot no certs | DNS must already point at the VPS before first issue; check `docker compose logs certbot` |
| Next.js build fails | `next.config.js` needs `output: "standalone"` (included) |
