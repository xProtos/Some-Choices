#!/bin/bash
# =============================================================================
# Rails container entrypoint (shared by web + worker)
#   • For the WEB process only: prepare the database (create + migrate,
#     no-op when already current). The worker skips this to avoid races.
#   • Clears any stale Puma pid so a crashed container can restart cleanly.
#
# Set SKIP_DB_PREPARE=1 to disable migrations on boot (e.g. many replicas —
# migrate once from a release task instead).
# =============================================================================
set -e

# Remove a possibly pre-existing server.pid for Rails/Puma
rm -f /rails/tmp/pids/server.pid

# Only the web server (puma) should touch the schema; the sidekiq worker must not.
case "$*" in
  *puma*)
    if [ "${SKIP_DB_PREPARE:-0}" != "1" ] && [ -f bin/rails ]; then
      echo "[entrypoint] Preparing database (db:prepare)..."
      bundle exec rails db:prepare || true
    fi
    ;;
esac

exec "$@"
