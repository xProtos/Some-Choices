# syntax=docker/dockerfile:1.7
# =============================================================================
# Vue 3 SPA (Vite + Router + Pinia + Tailwind + PrimeVue)
# Multi-stage: build static assets with Node, serve them with nginx.
#
# Highlights:
#   • BuildKit cache mounts on npm/pnpm store → fast rebuilds
#   • Tiny nginx runtime; non-root; SPA history-fallback baked in
#   • Gzip + long-lived asset caching handled by nginx.conf
# =============================================================================

# ---- deps ------------------------------------------------------------------
FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json* pnpm-lock.yaml* ./
RUN --mount=type=cache,target=/root/.npm \
    --mount=type=cache,target=/root/.local/share/pnpm/store \
    if [ -f pnpm-lock.yaml ]; then \
      corepack enable && pnpm install --frozen-lockfile; \
    else \
      npm install; \
    fi

# ---- build -----------------------------------------------------------------
FROM node:22-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN --mount=type=cache,target=/root/.npm \
    --mount=type=cache,target=/root/.local/share/pnpm/store \
    if [ -f pnpm-lock.yaml ]; then \
      corepack enable && pnpm run build; \
    else \
      npm run build; \
    fi

# ---- serve: nginx, non-root ------------------------------------------------
FROM nginxinc/nginx-unprivileged:1.27-alpine AS runner
# nginx-unprivileged already runs as UID 101 (non-root) and listens on 8080
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://127.0.0.1:8080/ >/dev/null 2>&1 || exit 1

LABEL org.opencontainers.image.title="vue-frontend" \
      org.opencontainers.image.description="Vue 3 SPA served by nginx" \
      org.opencontainers.image.source="https://github.com/xProtos/stacks"
