# syntax=docker/dockerfile:1.7
# =============================================================================
# Laravel 11 (PHP 8.3) — production image, Apache + PHP + PostgreSQL drivers
# Inertia.js-ready (pairs with the Vue frontend for a SPA feel without a
# separate REST API — see README).
#
# Drop your Laravel app into ./src (composer.json, artisan, app/, routes/, ...).
# On first run the entrypoint caches config/routes/views and migrates.
#
# Highlights:
#   • Composer deps installed via BuildKit cache mount (--no-dev, optimized)
#   • pdo_pgsql + redis + opcache extensions; production php.ini
#   • Non-root www-data; curl-based healthcheck; Apache version cloaked
# =============================================================================

# ---- vendor: install composer dependencies (cached) -----------------------
FROM composer:2 AS vendor
WORKDIR /app
COPY src/composer.json src/composer.lock* ./
RUN --mount=type=cache,target=/tmp/composer-cache \
    COMPOSER_CACHE_DIR=/tmp/composer-cache \
    composer install --no-dev --no-scripts --no-autoloader \
      --prefer-dist --ignore-platform-reqs || true

# ---- runtime: PHP 8.3 + Apache --------------------------------------------
FROM php:8.3-apache AS runtime

# System libs + PHP extensions Laravel needs (postgres, redis, zip, intl, gd)
RUN apt-get update \
 && apt-get install -y --no-install-recommends \
      curl libpq-dev libzip-dev libicu-dev libpng-dev libonig-dev unzip \
 && docker-php-ext-install pdo pdo_pgsql pgsql opcache zip intl gd bcmath \
 && pecl install redis && docker-php-ext-enable redis \
 && a2enmod rewrite headers \
 && rm -rf /var/lib/apt/lists/*

# Point Apache at Laravel's public/ dir
ENV APACHE_DOCUMENT_ROOT=/var/www/html/public
RUN sed -ri -e 's!/var/www/html!${APACHE_DOCUMENT_ROOT}!g' /etc/apache2/sites-available/*.conf \
 && sed -ri -e 's!/var/www/!${APACHE_DOCUMENT_ROOT}!g' /etc/apache2/apache2.conf /etc/apache2/conf-available/*.conf

# Production php.ini + OPcache + hardening
RUN mv "$PHP_INI_DIR/php.ini-production" "$PHP_INI_DIR/php.ini" \
 && { \
      echo "expose_php = Off"; \
      echo "display_errors = Off"; \
      echo "log_errors = On"; \
      echo "error_log = /proc/self/fd/2"; \
      echo "upload_max_filesize = 32M"; \
      echo "post_max_size = 32M"; \
      echo "memory_limit = 256M"; \
    } > "$PHP_INI_DIR/conf.d/zz-app.ini" \
 && { \
      echo "opcache.enable = 1"; \
      echo "opcache.memory_consumption = 128"; \
      echo "opcache.max_accelerated_files = 10000"; \
      echo "opcache.validate_timestamps = 0"; \
    } > "$PHP_INI_DIR/conf.d/zz-opcache.ini" \
 && { \
      echo "ServerTokens Prod"; \
      echo "ServerSignature Off"; \
      echo "TraceEnable Off"; \
    } > /etc/apache2/conf-available/zz-hardening.conf \
 && a2enconf zz-hardening

# Composer binary (for the autoloader dump at build & artisan at runtime)
COPY --from=composer:2 /usr/bin/composer /usr/bin/composer

WORKDIR /var/www/html

# App source + pre-installed vendor/ from the cached stage
COPY src/ /var/www/html/
COPY --from=vendor /app/vendor /var/www/html/vendor

# Finish composer: optimized autoloader (now that full source is present)
RUN --mount=type=cache,target=/tmp/composer-cache \
    COMPOSER_CACHE_DIR=/tmp/composer-cache \
    composer dump-autoload --optimize --no-dev || true \
 && chown -R www-data:www-data /var/www/html/storage /var/www/html/bootstrap/cache 2>/dev/null || true

COPY docker-entrypoint.sh /usr/local/bin/docker-entrypoint.sh
RUN chmod +x /usr/local/bin/docker-entrypoint.sh

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=5s --start-period=25s --retries=3 \
  CMD curl -fsS http://127.0.0.1/up >/dev/null || exit 1

LABEL org.opencontainers.image.title="vue-laravel-api" \
      org.opencontainers.image.description="Laravel 11 (PHP 8.3) backend, Inertia-ready" \
      org.opencontainers.image.source="https://github.com/xProtos/stacks"

ENTRYPOINT ["docker-entrypoint.sh"]
CMD ["apache2-foreground"]
