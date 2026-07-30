# syntax=docker/dockerfile:1.7
# =============================================================================
# Ruby on Rails 7.2 — production image (shared by the web + Sidekiq worker)
# Puma app server, PostgreSQL (pg), Redis, Hotwire assets.
#
# Drop your Rails app into this directory (Gemfile, config/, app/, bin/, ...).
# A representative Gemfile + puma.rb + sidekiq.yml are included to illustrate
# the recommended stack and to keep the image buildable before you add code.
#
# Highlights:
#   • Multi-stage: build toolchain (gcc, libpq-dev) never ships in runtime
#   • BuildKit cache mount on the gem cache → fast rebuilds
#   • Bootsnap precompile + asset precompile at build time
#   • Non-root 'rails' user; curl healthcheck on Rails' built-in /up endpoint
# =============================================================================

# ---- base: shared runtime libs for every stage ----------------------------
FROM ruby:3.3-slim AS base
WORKDIR /rails
ENV RAILS_ENV=production \
    BUNDLE_PATH=/usr/local/bundle \
    BUNDLE_WITHOUT=development:test \
    RUBY_YJIT_ENABLE=1
# Runtime deps only: libpq for pg, curl for healthcheck, procps for pgrep,
# postgresql-client for db tasks
RUN apt-get update \
 && apt-get install -y --no-install-recommends \
      curl libpq5 postgresql-client procps \
 && rm -rf /var/lib/apt/lists/*

# ---- build: compile gems + assets -----------------------------------------
FROM base AS build
RUN apt-get update \
 && apt-get install -y --no-install-recommends build-essential libpq-dev git \
 && rm -rf /var/lib/apt/lists/*

# Install gems first (cached layer). Ships a lockfile if present for
# reproducible builds; falls back to resolving from the Gemfile otherwise.
COPY Gemfile Gemfile.lock* ./
RUN --mount=type=cache,target=/usr/local/bundle/cache \
    bundle install \
 && rm -rf ~/.bundle/ "${BUNDLE_PATH}"/ruby/*/cache

# Copy the rest of the app
COPY . .

# Precompile bootsnap for faster boot
RUN bundle exec bootsnap precompile app/ lib/ 2>/dev/null || true

# Precompile assets (Hotwire/propshaft). SECRET_KEY_BASE is a throwaway here.
RUN SECRET_KEY_BASE=precompile-placeholder \
    bundle exec rails assets:precompile 2>/dev/null || true

# ---- runtime: slim final image, no compilers ------------------------------
FROM base AS runtime

# Copy compiled gems + app from the build stage
COPY --from=build /usr/local/bundle /usr/local/bundle
COPY --from=build /rails /rails

# Non-root user; own the dirs Rails writes to at runtime
RUN groupadd --system --gid 1000 rails \
 && useradd rails --uid 1000 --gid 1000 --create-home --shell /bin/bash \
 && mkdir -p tmp log storage \
 && chown -R rails:rails tmp log storage /usr/local/bundle

USER rails

COPY --chown=rails:rails --chmod=755 docker-entrypoint.sh /usr/local/bin/docker-entrypoint.sh
ENTRYPOINT ["docker-entrypoint.sh"]

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=25s --retries=3 \
  CMD curl -fsS http://127.0.0.1:3000/up >/dev/null || exit 1

LABEL org.opencontainers.image.title="rails-app" \
      org.opencontainers.image.description="Ruby on Rails 7.2 production image (web + Sidekiq worker)" \
      org.opencontainers.image.source="https://github.com/xProtos/stacks"

# Default = web server. The worker service overrides this with sidekiq.
CMD ["bundle", "exec", "puma", "-C", "config/puma.rb"]
