# syntax=docker/dockerfile:1.7
# =============================================================================
# Go API — static binary, tiny hardened runtime
#
# Highlights:
#   • BuildKit cache mounts on module + build cache → very fast rebuilds
#   • CGO disabled → fully static binary (the Go deployment superpower)
#   • Final image: alpine + non-root user + wget healthcheck (~10 MB total)
#   • `go mod tidy` at build resolves go.sum if you haven't committed one
# =============================================================================

# ---- build ----------------------------------------------------------------
FROM golang:1.23-alpine AS build
WORKDIR /src

# Warm the module cache from go.mod (+ go.sum when present)
COPY go.mod go.sum* ./
RUN --mount=type=cache,target=/go/pkg/mod \
    go mod download || true

COPY . .
RUN --mount=type=cache,target=/go/pkg/mod \
    --mount=type=cache,target=/root/.cache/go-build \
    go mod tidy && \
    CGO_ENABLED=0 GOOS=linux go build -trimpath \
      -ldflags="-s -w" -o /out/server .

# ---- run: minimal, non-root ------------------------------------------------
FROM alpine:3.21 AS runner
RUN apk add --no-cache ca-certificates tzdata \
 && addgroup -S -g 1001 app && adduser -S -u 1001 -G app app

COPY --from=build /out/server /usr/local/bin/server

USER app
EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://127.0.0.1:8080/health >/dev/null 2>&1 || exit 1

LABEL org.opencontainers.image.title="go-api" \
      org.opencontainers.image.description="Gin + GORM + HTMX static-binary API" \
      org.opencontainers.image.source="https://github.com/xProtos/stacks"

ENTRYPOINT ["server"]
