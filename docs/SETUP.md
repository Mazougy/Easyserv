# EasyServ setup guide

The README covers the standard Docker Compose startup. Run the commands below from the repository root. [Quick start](../README.md#run-locally)

## Administrator account

Replace the example email and names with the details for the administrator account. The command reads the password from standard input and stores its hash.

```bash
read -rsp 'New EasyServ admin password: ' EASYSERV_ADMIN_PASSWORD
printf '\n'
printf '%s\n' "$EASYSERV_ADMIN_PASSWORD" | \
  docker compose exec -T api php bin/create-admin.php admin@example.test Admin EasyServ
unset EASYSERV_ADMIN_PASSWORD
```

Sign in through EasyServ to open the administration dashboard.

On a host without a shell, such as Railway, set `ADMIN_EMAIL` and `ADMIN_PASSWORD` (and optionally `ADMIN_FIRST_NAME` and `ADMIN_LAST_NAME`) on the API service and redeploy. The container creates the administrator at startup when none exists yet. Remove `ADMIN_PASSWORD` after the first sign-in.

## phpMyAdmin and local storage

Start phpMyAdmin and sign in with `DB_USER` and `DB_PASSWORD` from `.env`. [Open phpMyAdmin](http://127.0.0.1:8080)

```bash
docker compose --profile admin up -d phpmyadmin
```

Compose stores MySQL data and uploaded photos in project volumes. Use `docker compose stop` to stop the containers while keeping saved data. Leave `VITE_API_ORIGIN` empty to use the frontend's same-origin proxy for `/api` and `/uploads`.

## Optional demo data

Copy `.env.example` to `.env.demo`, generate its three secrets, and set `DB_NAME=easyserv_demo`, `API_PORT=8101`, and `APP_ENV=development`. The demo runs in its own Compose project and seeds two accounts and three listings.

```bash
docker compose --env-file .env.demo -p easyserv-demo up -d --build --wait db api
read -rsp 'Demo account password: ' EASYSERV_DEMO_PASSWORD
printf '\n'
printf '%s\n' "$EASYSERV_DEMO_PASSWORD" | \
  docker compose --env-file .env.demo -p easyserv-demo exec -T api php bin/seed-demo.php
unset EASYSERV_DEMO_PASSWORD
```

The demo accounts are `provider@demo.easyserv.test` and `client@demo.easyserv.test`. Sign in with the password you supplied. Restart the frontend with `API_PORT=8101 npm --prefix frontend run dev` to connect it to the demo.

## Native PHP and MySQL

Install MySQL 8.4, Composer 2, and PHP 8.4 with `pdo_mysql`, `mbstring`, and `fileinfo`. On a local MySQL server, create a fresh database and a runtime account. Substitute your own database password.

```sql
CREATE DATABASE easyserv CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
CREATE USER 'easyserv'@'127.0.0.1' IDENTIFIED BY '<your-local-database-password>';
GRANT SELECT, INSERT, UPDATE, DELETE ON easyserv.* TO 'easyserv'@'127.0.0.1';
```

Use an administrator account to import the schema through phpMyAdmin or the MySQL CLI. Configure `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, and `JWT_SECRET` in the root `.env`. The PHP process needs write access to `backend/uploads/profiles` and `backend/uploads/services`. [Database schema](../backend/database/schema.sql)

```bash
mysql -u root -p easyserv < backend/database/schema.sql
composer --working-dir=backend install
php -d display_errors=0 -d upload_max_filesize=4M -d post_max_size=26M \
  -S 127.0.0.1:8000 -t backend/public backend/public/router.php
```

Start the React app with the README commands. For native administrator setup, use the password pipeline above with `php backend/bin/create-admin.php admin@example.test Admin EasyServ` in place of `docker compose exec`.

If you have a legacy database with the original three booking statuses, back it up and review its schema before applying the migration that adds `completed`. [Booking completion migration](../backend/database/migrations/001_booking_completion.sql)

## Production build

```bash
npm --prefix frontend ci
npm --prefix frontend run build
```

Serve `frontend/dist` with an `index.html` fallback for React routes. Route `/api/*` and `/uploads/*` to PHP using `backend/public` as the PHP web root. Forward the `Authorization` header and set the PHP and HTTP request limits to at least 26 MB, with a 4 MB per-file PHP limit. For Apache, enable `mod_rewrite` and allow the options in `backend/public/.htaccess`.

Set `APP_ENV=production`, use HTTPS, and list the frontend origin in `CORS_ORIGINS`. If the API has a separate domain, set `VITE_API_ORIGIN` to its HTTPS origin before building.
