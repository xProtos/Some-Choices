#!/bin/sh
# =============================================================================
# Django container entrypoint
#   1. Apply migrations (no-op when already up to date)
#   2. Launch gunicorn, auto-sizing workers to the container's CPU allowance
#
# Override worker count explicitly with GUNICORN_WORKERS if you prefer.
# =============================================================================
set -eu

echo "[entrypoint] Applying database migrations..."
python manage.py migrate --noinput

# Auto-scale workers: (2 * cores) + 1 is the gunicorn rule of thumb.
if [ -z "${GUNICORN_WORKERS:-}" ]; then
    CORES="$(nproc 2>/dev/null || echo 1)"
    GUNICORN_WORKERS=$(( CORES * 2 + 1 ))
fi

echo "[entrypoint] Starting gunicorn with ${GUNICORN_WORKERS} workers..."
exec gunicorn config.wsgi:application \
    --bind 0.0.0.0:8000 \
    --workers "${GUNICORN_WORKERS}" \
    --timeout "${GUNICORN_TIMEOUT:-60}" \
    --graceful-timeout "${GUNICORN_GRACEFUL_TIMEOUT:-30}" \
    --access-logfile - \
    --error-logfile - \
    --forwarded-allow-ips '*'
