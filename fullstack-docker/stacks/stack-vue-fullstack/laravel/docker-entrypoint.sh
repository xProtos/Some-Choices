#!/bin/sh
# =============================================================================
# Laravel container entrypoint
#   1. Ensure an APP_KEY exists (generate if missing)
#   2. Cache config / routes / views for production speed
#   3. Run migrations (safe: no-op when up to date)
#   4. Hand off to Apache
#
# Set SKIP_MIGRATE=1 to skip step 3 (e.g. multiple replicas — migrate once).
# =============================================================================
set -eu

cd /var/www/html

# Only run artisan if this actually looks like a Laravel app
if [ -f artisan ]; then
    if [ -z "${APP_KEY:-}" ]; then
        echo "[entrypoint] APP_KEY not set — generating an ephemeral one."
        php artisan key:generate --force || true
    fi

    echo "[entrypoint] Caching config/routes/views..."
    php artisan config:cache || true
    php artisan route:cache || true
    php artisan view:cache || true

    if [ "${SKIP_MIGRATE:-0}" != "1" ]; then
        echo "[entrypoint] Running migrations..."
        php artisan migrate --force || true
    fi
else
    echo "[entrypoint] No artisan file found — drop your Laravel app in ./src."
fi

exec "$@"
