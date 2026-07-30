# syntax=docker/dockerfile:1.7
# =============================================================================
# Node.js / Express API — production image
# Expects: package.json with "start": "node server.js" (or adjust CMD)
#
# Highlights:
#   • Multi-stage build; BuildKit cache mount on npm store
#   • Production-only node_modules; non-root user; dumb-init PID 1
# =============================================================================

FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json* ./
RUN --mount=type=cache,target=/root/.npm \
    if [ -f package-lock.json ]; then npm ci --omit=dev; else npm install --omit=dev; fi

FROM node:22-alpine AS runner
WORKDIR /app

RUN apk add --no-cache dumb-init

ENV NODE_ENV=production \
    PORT=4000

RUN addgroup --system --gid 1001 nodejs \
 && adduser --system --uid 1001 express

COPY --from=deps --chown=express:nodejs /app/node_modules ./node_modules
COPY --chown=express:nodejs . .

USER express
EXPOSE 4000

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD wget -qO- http://127.0.0.1:4000/health >/dev/null 2>&1 || exit 1

LABEL org.opencontainers.image.title="fullstack-express" \
      org.opencontainers.image.source="https://github.com/xProtos/stacks"

ENTRYPOINT ["dumb-init", "--"]
CMD ["node", "server.js"]
