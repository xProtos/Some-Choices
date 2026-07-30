# Stack Menu - four ready-to-deploy Docker setups for Coolify

Each folder is a **self-contained stack**: its own `docker-compose.yml`, its
own network, its own database. Deploy each one as a separate
"Docker Compose" resource in Coolify - they won't collide with each other.

None of them include a reverse proxy or certbot: **Coolify's Traefik does
domains + SSL** for every service you assign a domain to. Databases and Redis
never get a domain and never publish ports - internal-only.

| Stack | Folder | What's inside | Pick when... |
|---|---|---|---|
| 1. Django + Next.js | `stack-django-nextjs/` | Django REST (gunicorn) + Next.js (BFF) + PostgreSQL 16 + Redis | Your main projects: DRF API, Next.js frontend, JWT in httpOnly cookies |
| 2. LAMP | `stack-lamp/` | PHP 8.3/Apache + MariaDB 11.4 + phpMyAdmin | Classic PHP sites, quick experiments, anything MySQL-flavored |
| 3. Node + Mongo | `stack-node-mongo/` | Express + MongoDB 7 + Redis + mongo-express | Document-store APIs, realtime-ish apps, your VoIP/chat lobby experiments |
| 4. WordPress | `stack-wordpress/` | WordPress + MariaDB + Redis object cache | Blog/site you don't want to code |

## Deploying any of them on Coolify

1. Push the folder (or the whole repo) to Git.
2. Coolify -> **+ New** -> **Docker Compose** -> select repo (set *Base
   Directory* to the stack folder if you pushed all four in one repo).
3. Fill the required env vars (every `:?set in Coolify env` in the compose).
   Generate values: `openssl rand -base64 32`
4. Assign domains to the web services (ports are noted at the top of each
   compose file). DNS A-record -> your VPS IP.
5. Deploy. Traefik issues SSL automatically.

## Per-stack notes

### 1. Django + Next.js
- Drop your Django project into `backend/` (manage.py at the folder root,
  settings module `config.settings` - or edit the CMD in the Dockerfile).
- `backend/settings_docker_snippet.py` shows exactly what to merge into
  settings.py (DATABASE_URL, Redis cache, WhiteNoise, proxy-SSL headers).
- Drop your Next.js app into `frontend/` and keep `output: 'standalone'`
  in next.config.js.
- Strict BFF option: give only Next.js a public domain. Next.js API routes
  call `http://django:8000` internally, so Django is never exposed.

### 2. LAMP
- Your PHP code goes in `php/src/`.
- **phpMyAdmin is a big attack target.** Either don't give it a domain at
  all (enable it only when needed), or protect it - Coolify can add HTTP
  Basic Auth via Traefik labels, and at minimum use a non-guessable
  subdomain. Never leave it public and unprotected.

### 3. Node + Mongo
- Your Express app goes in `api/` (entry: server.js).
- Same warning for mongo-express as for phpMyAdmin - it has basic auth
  built in (ME_USER/ME_PASSWORD) but consider not exposing it at all.

### 4. WordPress
- No code needed. First visit runs the WP installer.
- After install: Plugins -> add **Redis Object Cache** -> it picks up
  WP_REDIS_HOST/WP_REDIS_PASSWORD from the config automatically.
- Uploads/themes/plugins persist in the `wp_data` volume.

## Shared conventions (all stacks)

- App containers run as non-root where we control the image.
- Healthchecks on every service; apps wait for the DB via
  `depends_on: condition: service_healthy`.
- Secrets only via env vars -> set them in Coolify (stored encrypted).
- No published DB ports. For a GUI, use phpMyAdmin/mongo-express or an SSH
  tunnel: `ssh -L 5432:localhost:5432 root@vps`.
