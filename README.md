# 🐳 docker-preppin — The Stack Collection

Nine production-ready, hardened Docker Compose stacks. Pick one, copy it to your
project, fill in `.env`, ship it.

## The menu

| Stack | Path | What it is |
|-------|------|------------|
| Django + Next.js | `stack-menu/stacks/stack-django-nextjs` | Python API + React SSR frontend + Postgres + Redis |
| Node + Mongo | `stack-menu/stacks/stack-node-mongo` | Express API + MongoDB + Redis + mongo-express |
| LAMP | `stack-menu/stacks/stack-lamp` | PHP 8.3 (Apache) + MariaDB + phpMyAdmin |
| WordPress | `stack-menu/stacks/stack-wordpress` | WordPress + MariaDB + Redis object cache |
| Fullstack (polyglot) | `fullstack-docker/fullstack` | Next.js + Express + PHP + FastAPI + MariaDB, optional nginx/certbot |
| Vue Full-Stack | `stack-menu/stacks/stack-vue-fullstack` | Vue 3/Vite/Pinia/PrimeVue + Fastify + Laravel + Postgres + Redis |
| Ruby Full-Stack | `stack-menu/stacks/stack-ruby-fullstack` | Rails 7.2 + Puma + Sidekiq + Postgres + Redis |
| Go Full-Stack | `stack-menu/stacks/stack-go-fullstack` | Gin + GORM + HTMX + Postgres, optional Prometheus/Grafana |
| Personal (messenger) | `stack-menu/stacks/stack-personal` | nginx subdomain proxy + Vue + Next + Express/Socket.IO + PHP + FastAPI + phpMyAdmin, external DB |

## Shared design (every stack)

- **Hardened by default**: `no-new-privileges`, non-root containers, pinned image
  tags, memory limits, JSON log rotation (10 MB × 3), healthcheck-gated startup.
- **BuildKit everywhere**: `# syntax=docker/dockerfile:1.7` + cache mounts.
  Build with `DOCKER_BUILDKIT=1` (default in modern Docker).
- **Secrets via env**: every stack has `.env.example` → copy to `.env`, fill in.
  `${VAR:?message}` vars are mandatory — compose refuses to start without them.
- **Coolify-first**: services `expose` ports instead of publishing them; assign
  domains in Coolify's UI and its Traefik handles SSL. For plain VPS use, add
  `ports:` mappings or use the stacks that include nginx.

## Universal quickstart

```bash
cd <stack-dir>
cp .env.example .env        # then EDIT IT (openssl rand -base64 48 for secrets)
docker compose config       # sanity check — prints resolved config
docker compose up -d --build
docker compose ps           # wait for "healthy"
docker compose logs -f      # watch it boot
```

## Universal tips

- **Validate before deploying:** `docker compose config --quiet && echo ok`
- **Rebuild one service:** `docker compose up -d --build <service>`
- **Tail one service:** `docker compose logs -f <service>`
- **Nuke and restart clean:** `docker compose down -v` (⚠️ `-v` deletes volumes/data!)
- **Never commit `.env`** — commit only `.env.example`.
- **Windows tip:** run compose from Git Bash or WSL2; Docker Desktop must be running.
