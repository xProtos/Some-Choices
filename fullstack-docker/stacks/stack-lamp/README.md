# LAMP Stack

**PHP 8.3 (Apache) + MariaDB 11.4 + phpMyAdmin** — the classic, tuned for 2026.

```
docker-compose.yml   3 services: mariadb, php, phpmyadmin
php/                 Dockerfile + your app in php/src/
```

## Quickstart

1. Drop your PHP app into `php/src/` (an example `index.php` with PDO and a
   `health.php` are included — keep `health.php`, the healthcheck uses it).
2. `cp .env.example .env`, set the two passwords.
3. `docker compose up -d --build`

## What's tuned for you

- **OPcache in production mode** (`validate_timestamps=0`): PHP files are
  cached in memory. ⚠️ This means **code changes require a container
  restart** (`docker compose restart php`). For active development, set
  `opcache.validate_timestamps=1` in the Dockerfile.
- **Apache hardened**: no version banners (ServerTokens Prod), TRACE disabled.
- **PHP errors go to the container log**, not the browser:
  `docker compose logs -f php`

## Tips & tricks

- **DB credentials reach PHP as env vars** — read with `getenv('DB_HOST')` etc.
  (see `src/index.php` for the PDO pattern).
- **MariaDB CLI:** `docker compose exec mariadb mariadb -u site -p site`
- **Import a dump:**
  `docker compose exec -T mariadb mariadb -u root -p"$MARIADB_ROOT_PASSWORD" site < dump.sql`
- **phpMyAdmin**: login with the MariaDB user/password. Protect the domain —
  or comment the service out and use SSH tunneling instead.
- **Composer?** Add `COPY --from=composer:2 /usr/bin/composer /usr/bin/composer`
  and a `composer install` RUN to the Dockerfile.

## Troubleshooting

| Symptom | Fix |
|---------|-----|
| Code changes don't show | OPcache — restart the php container (see above) |
| php unhealthy | You deleted `health.php` — restore it or change the HEALTHCHECK |
| Uploads fail >32 MB | Raise `upload_max_filesize`/`post_max_size` in the Dockerfile |
