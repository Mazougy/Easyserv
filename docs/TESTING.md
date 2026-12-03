# EasyServ verification

Use an isolated local MySQL database with its own uploads volume. The suites create test accounts, listings, bookings, and reviews and exercise administrator actions against those records.

## Isolated setup

Copy `.env.example` to `.env.test`. Generate separate values for `DB_PASSWORD`, `MYSQL_ROOT_PASSWORD`, and `JWT_SECRET`. Set `DB_NAME=easyserv_test`, `API_PORT=8100`, and `CORS_ORIGINS=http://127.0.0.1:4180`.

```bash
docker compose --env-file .env.test -p easyserv-test up -d --build --wait db api
curl -fsS http://127.0.0.1:8100/api/health
export EASYSERV_TEST_ADMIN_EMAIL=admin@qa.easyserv.test
read -rsp 'Test administrator password: ' EASYSERV_TEST_ADMIN_PASSWORD
printf '\n'
export EASYSERV_TEST_ADMIN_PASSWORD
printf '%s\n' "$EASYSERV_TEST_ADMIN_PASSWORD" | \
  docker compose --env-file .env.test -p easyserv-test exec -T api \
  php bin/create-admin.php "$EASYSERV_TEST_ADMIN_EMAIL" Test Admin
```

## Run the REST checks

Set `EASYSERV_TEST_JWT_SECRET` to the `JWT_SECRET` from `.env.test` for the expired-token fixture. With the test administrator variables still present, run the suite.

```bash
set -a
. ./.env.test
set +a
export EASYSERV_TEST_API=http://127.0.0.1:8100
export EASYSERV_TEST_FRONTEND=http://127.0.0.1:4180
export EASYSERV_TEST_JWT_SECRET="$JWT_SECRET"
node tests/api.mjs
```

The suite covers signup, login, account editing, role checks, JWT expiration, invalid and duplicate input, CORS, profile and service photos, availability, filtering, booking ownership and status, review eligibility, ban and unban, soft deletion, and logout. Its final line prints the test record IDs for inspecting persistence in MySQL.

## Run the browser checks

Build the frontend. Start the preview in one terminal and run Playwright from the terminal with the test administrator variables.

```bash
npm --prefix frontend ci
npm --prefix frontend exec -- playwright install chromium
npm --prefix frontend run build
API_PORT=8100 VITE_API_ORIGIN= npm --prefix frontend run preview -- --port 4180
```

```bash
EASYSERV_TEST_FRONTEND=http://127.0.0.1:4180 npm --prefix frontend run test:e2e
```

The browser checks use real PHP and MySQL data across client, provider, and administrator sessions. They cover the public pages, profile and service forms, booking and review lifecycle, moderation, the mobile menu, theme switching, and table scrolling. They also check the browser console for errors during the workflows.

PHP syntax and the MySQL booking enum can be checked independently.

```bash
find backend/src backend/public backend/bin -name '*.php' -exec php -l {} \;
docker compose --env-file .env.test -p easyserv-test exec -T db \
  sh -c 'MYSQL_PWD="$MYSQL_PASSWORD" mysql -u"$MYSQL_USER" "$MYSQL_DATABASE" -e "DESCRIBE bookings"'
```
