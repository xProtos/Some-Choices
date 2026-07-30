# syntax=docker/dockerfile:1.7
# =============================================================================
# Python 3.12 + FastAPI + uvicorn, MariaDB via PyMySQL
#
# Highlights:
#   • Multi-stage: build toolchain never ships; isolated virtualenv
#   • BuildKit cache mount on pip → fast rebuilds
#   • Non-root user; curl-based healthcheck; multiple uvicorn workers
# =============================================================================

FROM python:3.12-slim AS base
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1
WORKDIR /app

FROM base AS builder
RUN apt-get update \
 && apt-get install -y --no-install-recommends build-essential \
 && rm -rf /var/lib/apt/lists/*
RUN python -m venv /opt/venv
ENV PATH="/opt/venv/bin:$PATH"
COPY requirements.txt .
RUN --mount=type=cache,target=/root/.cache/pip \
    pip install -r requirements.txt

FROM base AS runtime
RUN apt-get update \
 && apt-get install -y --no-install-recommends curl \
 && rm -rf /var/lib/apt/lists/*

COPY --from=builder /opt/venv /opt/venv
ENV PATH="/opt/venv/bin:$PATH"

RUN useradd --system --uid 1001 --create-home appuser
COPY --chown=appuser:appuser . .

USER appuser
EXPOSE 8000

ENV UVICORN_WORKERS=2

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD curl -fsS http://127.0.0.1:8000/health >/dev/null || exit 1

LABEL org.opencontainers.image.title="fullstack-python" \
      org.opencontainers.image.source="https://github.com/xProtos/stacks"

CMD ["sh", "-c", "uvicorn main:app --host 0.0.0.0 --port 8000 --workers ${UVICORN_WORKERS:-2}"]
