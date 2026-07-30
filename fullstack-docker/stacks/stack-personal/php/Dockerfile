# syntax=docker/dockerfile:1.7
# =============================================================================
# PHP 8.3 + Apache, with MariaDB drivers (mysqli + pdo_mysql) + OPcache
# Put your PHP app in ./src (index.php etc.)
#
# Highlights:
#   • curl installed so the HEALTHCHECK actually works
#   • OPcache tuned for production; php.ini hardened
#   • Apache version/OS leakage locked down
# =============================================================================

FROM php:8.3-apache

RUN apt-get update \
 && apt-get install -y --no-install-recommends curl \
 && rm -rf /var/lib/apt/lists/*

RUN docker-php-ext-install mysqli pdo pdo_mysql opcache \
 && a2enmod rewrite headers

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
      echo "opcache.interned_strings_buffer = 16"; \
    } > "$PHP_INI_DIR/conf.d/zz-opcache.ini"

RUN { \
      echo "ServerTokens Prod"; \
      echo "ServerSignature Off"; \
      echo "TraceEnable Off"; \
    } > /etc/apache2/conf-available/zz-hardening.conf \
 && a2enconf zz-hardening

COPY src/ /var/www/html/

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD curl -fsS http://127.0.0.1/health.php >/dev/null || exit 1

LABEL org.opencontainers.image.title="fullstack-php" \
      org.opencontainers.image.source="https://github.com/xProtos/stacks"
