# syntax=docker/dockerfile:1.7
# =============================================================================
# PHP 8.3 + Apache, with MariaDB drivers (mysqli + pdo_mysql) + OPcache
# Put your PHP app in ./src (index.php etc.)
#
# Highlights:
#   • Production php.ini + hardened settings (expose_php off, errors logged)
#   • OPcache tuned for production (validate_timestamps off)
#   • curl installed so the HEALTHCHECK actually works
#   • Apache security headers + ServerTokens/ServerSignature locked down
# =============================================================================

FROM php:8.3-apache

# --- system deps: curl for healthcheck; libs for extensions --------------
RUN apt-get update \
 && apt-get install -y --no-install-recommends curl \
 && rm -rf /var/lib/apt/lists/*

# --- MariaDB/MySQL drivers + OPcache ------------------------------------
RUN docker-php-ext-install mysqli pdo pdo_mysql opcache \
 && a2enmod rewrite headers

# --- Sensible production php.ini + hardening -----------------------------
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

# --- Apache hardening: don't leak version / OS in headers ---------------
RUN { \
      echo "ServerTokens Prod"; \
      echo "ServerSignature Off"; \
      echo "TraceEnable Off"; \
    } > /etc/apache2/conf-available/zz-hardening.conf \
 && a2enconf zz-hardening

COPY src/ /var/www/html/

# Apache runs its worker processes as www-data already (non-root)
EXPOSE 80

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD curl -fsS http://127.0.0.1/health.php >/dev/null || exit 1

LABEL org.opencontainers.image.title="lamp-php" \
      org.opencontainers.image.description="PHP 8.3 + Apache + MariaDB drivers, production-tuned" \
      org.opencontainers.image.source="https://github.com/xProtos/stacks"
