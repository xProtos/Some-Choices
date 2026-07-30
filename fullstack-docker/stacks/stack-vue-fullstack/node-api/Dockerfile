# syntax=docker/dockerfile:1.7
# =============================================================================
# Fastify + TypeScript API — production image
# The SINGLE Node runtime in the Vue full-stack.
#
# Highlights:
#   • 3-stage: deps → build (tsc) → slim prod runtime (prod deps only)
#   • BuildKit cache mounts on npm store
#   • Non-root user; dumb-init PID 1; wget healthcheck on /health
# =============================================================================

# ---- deps: full install (incl. dev) for the TypeScript build --------------
FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json* ./
RUN --mount=type=cache,target=/root/.npm \
    if [ -f package-lock.json ]; then npm ci; else npm install; fi

# ---- build: compile TS → dist/ --------------------------------------------
FROM node:22-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

# ---- prod-deps: production-only node_modules ------------------------------
FROM node:22-alpine AS prod-deps
WORKDIR /app
COPY package.json package-lock.json* ./
RUN --mount=type=cache,target=/root/.npm \
    if [ -f package-lock.json ]; then npm ci --omit=dev; else npm install --omit=dev; fi

# ---- runner: tiny final image ---------------------------------------------
FROM node:22-alpine AS runner
WORKDIR /app
RUN apk add --no-cache dumb-init

ENV NODE_ENV=production \
    PORT=4000

RUN addgroup --system --gid 1001 nodejs \
 && adduser --system --uid 1001 fastify

COPY --from=prod-deps --chown=fastify:nodejs /app/node_modules ./node_modules
COPY --from=builder --chown=fastify:nodejs /app/dist ./dist
COPY --chown=fastify:nodejs package.json ./

USER fastify
EXPOSE 4000

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD wget -qO- http://127.0.0.1:4000/health >/dev/null 2>&1 || exit 1

LABEL org.opencontainers.image.title="vue-node-api" \
      org.opencontainers.image.description="Fastify + TypeScript API" \
      org.opencontainers.image.source="https://github.com/xProtos/stacks"

ENTRYPOINT ["dumb-init", "--"]
CMD ["node", "dist/server.js"]
