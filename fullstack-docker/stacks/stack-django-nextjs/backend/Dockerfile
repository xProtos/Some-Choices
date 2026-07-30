# syntax=docker/dockerfile:1.7
# =============================================================================
# Django REST + gunicorn — production image
# Put your Django project in this folder (manage.py at ./manage.py,
# settings module e.g. config.settings, wsgi at config.wsgi).
#
# Highlights:
#   • Multi-stage: heavy build toolchain never ships in the final image
#   • Isolated virtualenv copied wholesale → tiny, reproducible runtime
#   • BuildKit cache mount on pip → near-instant rebuilds
#   • Non-root runtime user, curl-based healthcheck
#   • Entrypoint auto-scales gunicorn workers to the host CPU count
# =============================================================================

# ---- base: shared env for every stage -------------------------------------
FROM python:3.12-slim AS base
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1 \
    PIP_ROOT_USER_ACTION=ignore
WORKDIR /app

# ---- builder: compile wheels into a clean virtualenv ----------------------
FROM base AS builder
RUN apt-get update \
 && apt-get install -y --no-install-recommends build-essential libpq-dev \
 && rm -rf /var/lib/apt/lists/*

RUN python -m venv /opt/venv
ENV PATH="/opt/venv/bin:$PATH"

COPY requirements.txt .
RUN --mount=type=cache,target=/root/.cache/pip \
    pip install -r requirements.txt

# ---- runtime: slim final image, no compilers --------------------------------
FROM base AS runtime

# Only the runtime shared libs (libpq5) + curl for the healthcheck
RUN apt-get update \
 && apt-get install -y --no-install-recommends libpq5 curl \
 && rm -rf /var/lib/apt/lists/*

# Bring in the ready-built virtualenv
COPY --from=builder /opt/venv /opt/venv
ENV PATH="/opt/venv/bin:$PATH"

# Non-root user
RUN useradd --system --uid 1001 --create-home appuser

# App source
COPY --chown=appuser:appuser . .

# Collect static at build time (WhiteNoise serves them at runtime)
RUN mkdir -p staticfiles \
 && SECRET_KEY=build-only DATABASE_URL=sqlite:////tmp/build.db \
    python manage.py collectstatic --noinput || true \
 && chown -R appuser:appuser /app

COPY --chown=appuser:appuser docker-entrypoint.sh /usr/local/bin/docker-entrypoint.sh
RUN chmod +x /usr/local/bin/docker-entrypoint.sh

USER appuser
EXPOSE 8000

# Tunable at runtime without a rebuild
ENV GUNICORN_TIMEOUT=60 \
    GUNICORN_GRACEFUL_TIMEOUT=30

HEALTHCHECK --interval=30s --timeout=5s --start-period=25s --retries=3 \
  CMD curl -fsS http://127.0.0.1:8000/api/health/ >/dev/null || exit 1

LABEL org.opencontainers.image.title="django-backend" \
      org.opencontainers.image.description="Django REST + gunicorn production image" \
      org.opencontainers.image.source="https://github.com/xProtos/stacks"

ENTRYPOINT ["docker-entrypoint.sh"]
