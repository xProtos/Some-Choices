# syntax=docker/dockerfile:1.7
# Express + Socket.IO — production image (see stack siblings for pattern docs)
FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json* ./
RUN --mount=type=cache,target=/root/.npm \
    if [ -f package-lock.json ]; then npm ci --omit=dev; else npm install --omit=dev; fi

FROM node:22-alpine AS runner
WORKDIR /app
RUN apk add --no-cache dumb-init
ENV NODE_ENV=production PORT=4000
RUN addgroup --system --gid 1001 nodejs && adduser --system --uid 1001 api
COPY --from=deps --chown=api:nodejs /app/node_modules ./node_modules
COPY --chown=api:nodejs . .
USER api
EXPOSE 4000
HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD wget -qO- http://127.0.0.1:4000/health >/dev/null 2>&1 || exit 1
LABEL org.opencontainers.image.title="personal-express-realtime" \
      org.opencontainers.image.source="https://github.com/xProtos/stacks"
ENTRYPOINT ["dumb-init", "--"]
CMD ["node", "server.js"]
