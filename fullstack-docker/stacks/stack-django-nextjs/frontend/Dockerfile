# syntax=docker/dockerfile:1.7
# =============================================================================
# Next.js — multi-stage production build (standalone output)
# Requires in next.config.js:   output: 'standalone'
#
# Highlights:
#   • BuildKit cache mounts on npm/pnpm store → fast, incremental rebuilds
#   • Works with either npm or pnpm (auto-detected from the lockfile)
#   • Final image ships only .next/standalone + static assets (tiny)
#   • Non-root runtime user, wget-based healthcheck
# =============================================================================

# ---- deps: install node_modules once, cached ------------------------------
FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json* pnpm-lock.yaml* ./
RUN --mount=type=cache,target=/root/.npm \
    --mount=type=cache,target=/root/.local/share/pnpm/store \
    if [ -f pnpm-lock.yaml ]; then \
      corepack enable && pnpm install --frozen-lockfile; \
    else \
      npm ci; \
    fi

# ---- build ----------------------------------------------------------------
FROM node:22-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1 \
    NODE_ENV=production
RUN --mount=type=cache,target=/root/.npm \
    --mount=type=cache,target=/root/.local/share/pnpm/store \
    if [ -f pnpm-lock.yaml ]; then \
      corepack enable && pnpm run build; \
    else \
      npm run build; \
    fi

# ---- run: tiny image, non-root user ---------------------------------------
FROM node:22-alpine AS runner
WORKDIR /app

# dumb-init gives us proper PID-1 signal handling for graceful shutdowns
RUN apk add --no-cache dumb-init

ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0

RUN addgroup --system --gid 1001 nodejs \
 && adduser --system --uid 1001 nextjs

# Standalone output = server.js + minimal node_modules
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=builder --chown=nextjs:nodejs /app/public ./public

USER nextjs
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3000/ >/dev/null 2>&1 || exit 1

LABEL org.opencontainers.image.title="nextjs-frontend" \
      org.opencontainers.image.description="Next.js standalone production image" \
      org.opencontainers.image.source="https://github.com/xProtos/stacks"

ENTRYPOINT ["dumb-init", "--"]
CMD ["node", "server.js"]
