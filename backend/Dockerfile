FROM composer:2 AS dependencies

WORKDIR /app
COPY composer.json composer.lock ./
COPY src/ src/
RUN composer install --no-dev --no-interaction --prefer-dist --no-progress --optimize-autoloader

FROM php:8.4-cli

RUN docker-php-ext-install -j"$(nproc)" pdo_mysql
COPY php.ini /usr/local/etc/php/conf.d/easyserv.ini

WORKDIR /app
COPY --from=dependencies /app/vendor/ vendor/
COPY src/ src/
COPY public/ public/
COPY bin/ bin/
COPY database/ database/
RUN mkdir -p uploads/profiles uploads/services \
    && chown -R www-data:www-data uploads

USER www-data
EXPOSE 8000
CMD ["sh", "-c", "mkdir -p uploads/profiles uploads/services; php bin/install-schema.php || echo 'Schema check failed; starting anyway.'; php bin/ensure-admin.php || echo 'Administrator setup skipped.'; exec php -S 0.0.0.0:${PORT:-8000} -t public public/router.php"]
