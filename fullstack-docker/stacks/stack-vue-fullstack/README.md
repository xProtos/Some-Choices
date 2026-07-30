# Vue 3 Full-Stack Ecosystem

**Vue 3 + Vite + Router + Pinia + Tailwind + PrimeVue** (nginx-served SPA)
**+ Fastify/TypeScript** (the single Node runtime) **+ Laravel 11** (Inertia-ready)
**+ PostgreSQL + Redis.**

```
frontend/    complete buildable Vue 3 SPA (demo views included)
node-api/    Fastify + TS: /health, CORS, helmet, pg + ioredis
laravel/     Dockerfile + entrypoint; drop your Laravel app in laravel/src/
```

## Quickstart

1. `cp .env.example .env` — set passwords; generate the Laravel key:
   `php artisan key:generate --show` (or temporarily any `base64:...` string).
2. Laravel is optional at first — comment the service out until you scaffold
   an app into `laravel/src/` (`composer create-project laravel/laravel src`).
3. `docker compose up -d --build`
4. The frontend's home page has a **"Ping Node API"** button — instant smoke test.

## Architecture notes

- The Vue app is built to static files and served by **unprivileged nginx**
  (port 8080) with SPA history-fallback — deep links like `/about` just work.
- **Why Fastify, not Express/Nuxt?** One Node runtime, and Fastify's JSON
  throughput is roughly 2× Express. Nuxt would add SSR (a second Node server);
  add it later if SEO demands it.
- **Inertia path**: install `inertiajs/inertia-laravel` + `@inertiajs/vue3` to
  drive the Vue frontend from Laravel with no REST layer at all.
- **Supabase/Firebase**: drop the postgres service and point `DATABASE_URL`
  (and frontend env) at them — notes in `.env.example`.

## Tips & tricks

- **Frontend dev loop**: don't rebuild containers — `cd frontend && npm install
  && npm run dev`. Vite proxies `/api/node` and `/api/php` to localhost
  backends (see `vite.config.js`).
- **Swap PrimeVue for Vuetify**: it's one import block in `src/main.js`.
- **Laravel artisan:** `docker compose exec laravel php artisan <cmd>`
- **Multiple Laravel replicas?** Set `SKIP_MIGRATE=1` on all but one.

## Troubleshooting

| Symptom | Fix |
|---------|-----|
| frontend 404s on refresh | You replaced nginx.conf and lost `try_files ... /index.html` |
| node-api can't reach redis | Password mismatch — REDIS_URL is built from REDIS_PASSWORD automatically, check .env |
| laravel unhealthy | No app in laravel/src yet (healthcheck hits Laravel's /up) — scaffold or comment out |
