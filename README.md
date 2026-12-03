# EasyServ

EasyServ is a local micro-service marketplace built as a university project. Clients discover services and request bookings. Providers publish listings, set weekly availability, and manage requests. Clients can review completed bookings. Administrators monitor and moderate the platform.

The reconstruction follows the supplied presentation, recordings, and screenshots. The notes map the recovered backlog, database fields, and workflows to the implementation. [Reconstruction notes](RECONSTRUCTION_NOTES.md)

## Features

- Public marketplace with filters for title, provider, category, city, and price
- JWT sign-in, client profiles, profile photo uploads, and provider onboarding
- Provider listings with galleries, contact links, weekly availability, and fixed or on-request prices
- Client and provider booking histories, accept and reject actions, completion, and in-app booking updates
- One review per completed booking, with service and provider rating summaries
- Admin statistics and records, account bans and unbans, and service and review moderation

A provider can request bookings from other providers using the same account. Administrator accounts are provisioned from the command line.

## Stack and project structure

React, JavaScript, HTML5, CSS3, React Router, and Vite power the frontend. PHP 8.4 serves the REST API, uses PDO for MySQL 8.4, and signs JWTs with `firebase/php-jwt`. phpMyAdmin is available for database administration. The development workflow supports VS Code, Postman, Git, and GitHub.

```text
React frontend  ── HTTP / JSON ──  PHP REST API  ── PDO / SQL ──  MySQL
```

| Path | Contents |
| --- | --- |
| `frontend/src/` | React routes, shared components, authentication context, API client, styles, and application assets |
| `backend/public/` | PHP entry point and request routing |
| `backend/src/` | Controllers, middleware, models, validation, and upload handling |
| `backend/uploads/` | Runtime profile and service photos in the native setup |
| `backend/bin/` | Administrator provisioning and optional development seed |
| `database/` | Fresh-install schema and legacy booking migration |
| `tests/`, `frontend/tests/` | API and Chromium verification |
| `docs/` | API reference and test setup |
| `resources/` | Local reconstruction references, excluded by Git |

## Run locally with Docker Compose

Use Docker with Compose v2 and Node.js 22.12 or newer. Node.js 20.19 also works. Run commands from the repository root.

1. Copy the configuration template.

   ```bash
   cp .env.example .env
   chmod 600 .env
   ```

   Set `DB_PASSWORD`, `MYSQL_ROOT_PASSWORD`, and `JWT_SECRET` in `.env`. Generate a fresh value for each using `openssl rand -hex 32`. The frontend uses the same-origin proxy when `VITE_API_ORIGIN` is empty.

2. Start PHP and MySQL. Compose imports `database/schema.sql` when it creates a new database volume.

   ```bash
   docker compose up -d --build --wait
   curl -fsS http://127.0.0.1:8000/api/health
   ```

3. Start the frontend.

   ```bash
   npm --prefix frontend ci
   npm --prefix frontend run dev
   ```

   Open [EasyServ](http://127.0.0.1:5173). The PHP API runs at `http://127.0.0.1:8000/api`.

4. To inspect the database, start phpMyAdmin and sign in with `DB_USER` and `DB_PASSWORD` from `.env`.

   ```bash
   docker compose --profile admin up -d phpmyadmin
   ```

   Open [phpMyAdmin](http://127.0.0.1:8080). Compose keeps MySQL and uploads in project volumes. `docker compose stop` stops the services while retaining the saved data.

### Create an administrator

Choose the email, name, and password for the account. The command reads the password from standard input and stores its hash. Replace the example email with the administrator's email.

```bash
read -rsp 'New EasyServ admin password: ' EASYSERV_ADMIN_PASSWORD
printf '\n'
printf '%s\n' "$EASYSERV_ADMIN_PASSWORD" | \
  docker compose exec -T api php bin/create-admin.php admin@example.test Admin EasyServ
unset EASYSERV_ADMIN_PASSWORD
```

Sign in at `/login` to open the admin dashboard. From there, use the Users, Services, Bookings, and Reviews tabs.

### Optional demo data

A fresh database starts empty. Create a separate Compose project for two sample accounts and three listings. Copy `.env.example` to `.env.demo`, generate its secrets, and set `DB_NAME=easyserv_demo`, `API_PORT=8101`, and `APP_ENV=development`. Supply a password to use for both demo accounts.

```bash
docker compose --env-file .env.demo -p easyserv-demo up -d --build --wait db api
read -rsp 'Demo account password: ' EASYSERV_DEMO_PASSWORD
printf '\n'
printf '%s\n' "$EASYSERV_DEMO_PASSWORD" | \
  docker compose --env-file .env.demo -p easyserv-demo exec -T api php bin/seed-demo.php
unset EASYSERV_DEMO_PASSWORD
```

The demo accounts are `provider@demo.easyserv.test` and `client@demo.easyserv.test`. Start or restart the frontend with `API_PORT=8101 npm --prefix frontend run dev` to connect it to the demo API. Use the same workflow below with accounts you register yourself on a fresh database.

### Demo workflow

1. Register and sign in as a client. Update the profile and upload a photo.
2. Choose **Become a provider**, write a bio, and publish a service with a price or **Price on request**, photos, and an availability range for today.
3. Sign in as a second client in a separate browser session. Find the service, choose today's date, and request a booking.
4. Open **Provider bookings** from the provider account. Accept the request and choose **Mark complete** after the work is done.
5. Return to **My bookings** in the client account and submit a rating and comment. Open the service or public provider profile to see the rating.
6. Sign in as the administrator to view records, ban and unban an account, and moderate the listing and review.

## Native PHP and MySQL setup

Install MySQL 8.4, PHP 8.4 with `pdo_mysql`, `mbstring`, and `fileinfo`, and Composer 2. Use phpMyAdmin or a MySQL administration account to create an empty `easyserv` database. For example, run the following on a local MySQL server with an administrative account and substitute your own password.

```sql
CREATE DATABASE easyserv CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
CREATE USER 'easyserv'@'127.0.0.1' IDENTIFIED BY '<your-local-database-password>';
GRANT SELECT, INSERT, UPDATE, DELETE ON easyserv.* TO 'easyserv'@'127.0.0.1';
```

Select the empty database in phpMyAdmin and use **Import** to load [database/schema.sql](database/schema.sql). The equivalent CLI command uses an administration account.

```bash
mysql -u root -p easyserv < database/schema.sql
composer --working-dir=backend install
php -d display_errors=0 -d upload_max_filesize=4M -d post_max_size=26M \
  -S 127.0.0.1:8000 -t backend/public backend/public/router.php
```

Use the root `.env` to configure the MySQL host, port, database, credentials, and JWT secret. The PHP process needs write access to `backend/uploads/profiles` and `backend/uploads/services`. For native administrator provisioning, replace the Compose command in the password pipeline with `php backend/bin/create-admin.php admin@example.test Admin EasyServ`. Start the frontend with the same npm commands as above.

If you have an older EasyServ database with the original three booking statuses, back it up and review its schema before applying the [booking completion migration](database/migrations/001_booking_completion.sql). The migration changes the booking enum only. Use the fresh schema for an empty database.

## Build and host

```bash
npm --prefix frontend ci
npm --prefix frontend run build
```

Serve `frontend/dist` with an `index.html` fallback for React routes. Route `/api/*` and `/uploads/*` to the PHP application, whose web root is `backend/public`. Use PHP-FPM or Apache for a public deployment. For Apache, enable `mod_rewrite` and allow the rewrite and directory options in the supplied `.htaccess`. Forward the `Authorization` header to PHP. Configure PHP for 4 MB per file and at least 26 MB per request, and match the HTTP server's request limit.

Set `APP_ENV=production`, configure HTTPS, and list the exact frontend origin in `CORS_ORIGINS`. For a separate API domain, set `VITE_API_ORIGIN` to the HTTPS origin before building. Keep the database, JWT secret, and upload storage private to the server. The browser uses session storage for bearer tokens. Signing out revokes the account's currently issued sessions.

Booking dates follow the service's weekly availability and the application calendar, which defaults to Africa/Tunis. The provider can complete an accepted booking on or after the booked date. Moderation preserves stored booking and review records. Removed reviews stop counting toward public ratings.

See the API reference for Postman requests and the verification guide for the isolated test stack. [API reference](docs/API.md) · [Verification](docs/TESTING.md)
