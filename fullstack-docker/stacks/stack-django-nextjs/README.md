# Django + Next.js Stack

**Django REST (gunicorn) + Next.js BFF + PostgreSQL + Redis** — the classic
"Python brain, React face" architecture.

```
docker-compose.yml   4 services: postgres, redis, django, nextjs
backend/             Django Dockerfile + entrypoint + settings snippet
frontend/            Next.js Dockerfile (standalone output)
```

## Quickstart

1. Put your Django project in `backend/` (manage.py at the root, settings at
   `config.settings`, wsgi at `config.wsgi`). Merge `settings_docker_snippet.py`
   into your settings.
2. Put your Next.js app in `frontend/` — **`next.config.js` must contain
   `output: "standalone"`** (a starter one is included).
3. `cp .env.example .env`, fill in secrets (`openssl rand -base64 48`).
4. `docker compose up -d --build`

## How it fits together

- **BFF pattern**: the browser only talks to Next.js; Next.js server-side calls
  Django at `http://django:8000` over the internal network. You can skip giving
  Django a public domain entirely.
- **Migrations run automatically** on web boot (`docker-entrypoint.sh`). Safe:
  no-op when current.
- **Gunicorn workers auto-scale** to `(2 × CPU) + 1`. Override with
  `GUNICORN_WORKERS` env — no rebuild needed.
- **Static files** are collected at build time and served by WhiteNoise — no
  separate static server needed.

## Tips & tricks

- **Health endpoint required**: the healthcheck hits `/api/health/`. Add a
  trivial view that returns 200, or change the path in `backend/Dockerfile`.
- **Shell into Django:** `docker compose exec django python manage.py shell`
- **Create a superuser:** `docker compose exec django python manage.py createsuperuser`
- **Django says CSRF error behind proxy?** Check `CSRF_TRUSTED_ORIGINS` includes
  your https:// frontend domain.
- **Next.js can't reach Django?** Use `DJANGO_API_URL` (already injected) in
  server-side code only — browser code can't resolve `http://django:8000`.

## Troubleshooting

| Symptom | Fix |
|---------|-----|
| django unhealthy | No `/api/health/` route — add one or edit the HEALTHCHECK |
| collectstatic failed at build | It's `\|\| true`-guarded; check STATIC_ROOT in settings |
| psycopg errors | DATABASE_URL malformed — check special chars in password are URL-encoded |
