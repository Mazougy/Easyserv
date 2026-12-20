<img src="frontend/public/easyserv-mark.webp" alt="EasyServ emblem" width="64" align="right">

# EasyServ

EasyServ is a local services marketplace built as a university project. It brings service discovery, booking, and reviews into one place.

- **Clients** filter local offers by city, category, provider, or price, request a booking on an available day, and review completed work.
- **Providers** publish listings with photos and weekly availability, accept or reject requests, and can book services from other providers.
- **Administrators** monitor users, listings, bookings, and reviews. They can ban or unban accounts and remove inappropriate listings or reviews.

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

## Publish the frontend on GitHub Pages

GitHub Pages serves static files only, so it hosts the React frontend while the PHP API and MySQL run on a separate host.

1. In the repository, open **Settings → Pages** and set **Source** to **GitHub Actions**.
2. Deploy the API somewhere with HTTPS and add `https://mazougy.github.io` to its `CORS_ORIGINS`.
3. Under **Settings → Secrets and variables → Actions → Variables**, create `VITE_API_ORIGIN` with the API address, without a trailing slash.
4. Push to `main` or run the **Deploy frontend to GitHub Pages** workflow. The site appears at `https://mazougy.github.io/Easyserv/`.

Without `VITE_API_ORIGIN`, the pages load but sign-in and listings cannot reach an API.

## Project guide

- `frontend/` contains the React app, `backend/` contains the PHP API, which also holds the MySQL schema and migrations in `backend/database/`.
- Administrator setup, phpMyAdmin, demo data, and native installation. [Setup guide](docs/SETUP.md)
- [API reference](docs/API.md) · [Testing guide](docs/TESTING.md) · [Reconstruction notes](RECONSTRUCTION_NOTES.md)

## Author

**Adam Marzougui** · Computer Science student, Faculty of Sciences of Monastir · 2025–2026
