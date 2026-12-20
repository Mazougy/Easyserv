<div align="center">

<img src="frontend/public/easyserv-mark.webp" alt="EasyServ emblem" width="84">

# EasyServ

**Local services made easy: find, book and review trusted providers near you.**

[**Live demo**](https://mazougy.github.io/Easyserv/) · [API reference](docs/API.md) · [Setup guide](docs/SETUP.md)

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-7-646CFF?logo=vite&logoColor=white)
![PHP](https://img.shields.io/badge/PHP-8.4-777BB4?logo=php&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-8.4-4479A1?logo=mysql&logoColor=white)
![Hosted on](https://img.shields.io/badge/hosted%20on-GitHub%20Pages%20%2B%20Railway-181717?logo=github)

<img src="docs/screenshots/home.jpg" alt="EasyServ homepage" width="860">

</div>

EasyServ is a local services marketplace built as a university project at the Faculty of Sciences of Monastir. It brings service discovery, booking, and reviews into one place.

- **Clients** filter local offers by city, category, provider, or price, request a booking on an available day, and review completed work.
- **Providers** publish listings with photos and weekly availability, accept or reject requests, and can book services from other providers.
- **Administrators** monitor users, listings, bookings, and reviews. They can ban or unban accounts and remove inappropriate listings or reviews.

## Highlights

- **Simple booking flow**: find a service, compare providers and reviews, pick an available day, then follow the request until it is completed.
- **Checked forms**: names accept letters only, emails must be valid, phone numbers must be Tunisian (8 digits, optional `+216`), and the city is chosen from the 24 Tunisian governorates. The same rules run in the browser and on the API.
- **Reviews tied to real bookings**: only a completed booking can be reviewed, once.
- **Polished interface**: dark and light themes, a typing hero title, smooth button, image and logo effects, and reduced motion support.
- **Secure by default**: hashed passwords, JWT sessions that can be revoked, role and ownership checks, prepared SQL statements, and validated image uploads.

<p align="center">
  <img src="docs/screenshots/how-it-works.jpg" alt="How it works: Find, Choose, Book" width="420">
  <img src="docs/screenshots/register-validation.jpg" alt="Registration form with validation messages" width="300">
</p>

## Architecture

```mermaid
flowchart LR
    UI["React frontend"] -->|"HTTP and JSON"| API["PHP 8.4 REST API"]
    API -->|"PDO prepared statements"| DB[("MySQL 8.4")]
    API -->|"Reads and writes photos"| MEDIA["Upload storage"]
```

- **React and React Router** organize the marketplace, account, provider, and admin pages. The interface uses JavaScript, HTML, and CSS. A shared API client sends JSON requests and uses multipart forms for photo uploads.
- **PHP 8.4** handles requests through REST controllers and middleware. The API validates input, verifies JWT bearer tokens with `firebase/php-jwt`, and checks roles and ownership on protected routes. Passwords are hashed before storage.
- **MySQL 8.4** links users, service listings, weekly availability, bookings, and reviews through foreign keys. Profile and service photos live in `backend/uploads/`. MySQL stores their relative paths. [Database schema](backend/database/schema.sql)

When a client requests a booking, React sends the service ID and date to `POST /api/bookings`. PHP checks the provider’s availability and creates a pending booking in MySQL.

### Development and testing

**Vite** runs and builds the React app, and **Composer** manages PHP dependencies. **Docker Compose** runs the API and MySQL locally, with **phpMyAdmin** available for inspecting the database.

Use **Postman** for manual API requests. The project includes a **Node.js** API integration suite and **Playwright** browser tests for client, provider, and admin workflows. [API reference](docs/API.md) · [Testing guide](docs/TESTING.md)

## Run locally

Use Docker with Compose v2 and Node.js 20.x (20.19+) or 22.12 and newer.

1. Clone the repository and copy the environment template.

   ```bash
   git clone https://github.com/Mazougy/Easyserv.git EasyServ
   cd EasyServ
   cp .env.example .env
   ```

2. Set `DB_PASSWORD`, `MYSQL_ROOT_PASSWORD`, and `JWT_SECRET` in `.env`. Generate a separate value for each with `openssl rand -hex 32`.

3. Start PHP and MySQL, then run the frontend.

   ```bash
   docker compose up -d --build --wait
   npm --prefix frontend ci
   npm --prefix frontend run dev
   ```

   Compose imports the schema when it initializes a new database volume. To preview the homepage and navigation, run the two npm commands on their own. [Open EasyServ](http://127.0.0.1:5173) · [API health check](http://127.0.0.1:8000/api/health)

### Try a booking

Register two accounts and use separate browser sessions. With the first account, become a provider and publish a service with availability for today. With the second, request a booking. Accept and mark it complete as the provider, then submit a review as the client.

## Deployment

The live site is split across two hosts:

| Part | Host | Notes |
| --- | --- | --- |
| React frontend | GitHub Pages, `https://mazougy.github.io/Easyserv/` | Built and published by `.github/workflows/pages.yml` on every push that changes `frontend/`. |
| PHP API | Railway service with root directory `backend` | Built from `backend/Dockerfile`. Listens on Railway's `PORT`. |
| MySQL 8.4 | Railway service with a volume at `/var/lib/mysql` | The API creates the tables on an empty database at startup (`backend/bin/install-schema.php`). |
| Uploaded photos | Railway volume at `/app/uploads` | Without a volume, photos are lost on redeploy. |

**Frontend.** In **Settings → Pages**, set **Source** to **GitHub Actions**. The workflow reads the API address from the repository variable `VITE_API_ORIGIN` and falls back to the production API when it is not set.

**API.** Set these variables on the Railway service: `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `JWT_SECRET` (at least 32 characters), `CORS_ORIGINS=https://mazougy.github.io`, and `APP_TIMEZONE=Africa/Tunis`. Create the first administrator from a shell inside the container with `php bin/create-admin.php`. [Setup guide](docs/SETUP.md)

## Project guide

- `frontend/` contains the React app, `backend/` contains the PHP API, which also holds the MySQL schema and migrations in `backend/database/`.
- Administrator setup, phpMyAdmin, demo data, and native installation. [Setup guide](docs/SETUP.md)
- [API reference](docs/API.md) · [Testing guide](docs/TESTING.md) · [Reconstruction notes](RECONSTRUCTION_NOTES.md)

## Author

**Adam Marzougui** · Computer Science student, Faculty of Sciences of Monastir · 2025–2026
