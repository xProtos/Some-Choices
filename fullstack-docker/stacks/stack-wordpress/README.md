# WordPress Stack

**WordPress 6 (PHP 8.3) + MariaDB 11.4 + Redis object cache.** No Dockerfiles —
pure official images.

## Quickstart

1. `cp .env.example .env`, set the three passwords.
2. `docker compose up -d`
3. Open the site → run the 5-minute WordPress installer.
4. Install the **"Redis Object Cache"** plugin → it picks up
   `WP_REDIS_HOST`/`WP_REDIS_PASSWORD` automatically → click *Enable*.

## What's pre-hardened

- `DISALLOW_FILE_EDIT` — the dashboard theme/plugin editor (a top attack
  vector) is disabled.
- Reverse-proxy HTTPS detection is baked in (`X-Forwarded-Proto`) — no
  mixed-content chaos behind Coolify/Traefik.
- Redis has its own persistent volume + password.

## Tips & tricks

- **WP-CLI without installing anything:**
  `docker compose exec wordpress bash` then use `php` directly, or add a
  wp-cli container when you need bulk ops.
- **Backup = 2 things**: the DB and `wp_data` volume (uploads/themes/plugins):
  ```bash
  docker compose exec mariadb mariadb-dump -u root -p"$MARIADB_ROOT_PASSWORD" wordpress > wp.sql
  docker run --rm -v stack-wordpress_wp_data:/data -v "$PWD":/backup alpine tar czf /backup/wp-files.tgz -C /data .
  ```
- **Migrating an existing site in?** Import the SQL, copy files into the
  volume, then search-replace the domain (WP stores absolute URLs).
- **Upgrades**: bump the pinned image tag (e.g. `wordpress:6-php8.3-apache`)
  and `docker compose up -d` — core files live in the volume and WP will
  self-update its DB schema.

## Troubleshooting

| Symptom | Fix |
|---------|-----|
| Redirect loop | Proxy not sending `X-Forwarded-Proto: https` — check Traefik/Coolify config |
| "Error establishing DB connection" | MariaDB still starting (30 s) or password changed after first boot (volume keeps the old one) |
