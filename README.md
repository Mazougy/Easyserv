<img src="frontend/public/easyserv-mark.webp" alt="EasyServ emblem" width="64" align="right">

# EasyServ

EasyServ is a local services marketplace built as a university project. It brings service discovery, booking, and reviews into one place.

- Clients filter local offers by city, category, provider, or price, request a booking on an available day, and review completed work.
- Providers publish listings with photos and weekly availability, accept or reject requests, and can book services from other providers.
- Administrators monitor users, listings, bookings, and reviews. They can ban or unban accounts and remove inappropriate listings or reviews.

The React frontend uses React Router and calls a PHP 8.4 REST API over HTTP and JSON. The API uses JWT for authentication and PDO to access MySQL 8.4.

## Run locally

Use Docker with Compose v2 and Node.js 20.x (20.19+) or 22.12 and newer.

1. Clone the repository and copy the environment template.

   git clone https://github.com/Mazougy/Easyserv.git EasyServ
cd EasyServ
cp .env.example .env
2. Set DB_PASSWORD, MYSQL_ROOT_PASSWORD, and JWT_SECRET in .env. Generate a separate value for each with openssl rand -hex 32.
3. Start PHP and MySQL, then run the frontend.

   docker compose up -d --build --wait
npm --prefix frontend ci
npm --prefix frontend run dev

   Compose imports the schema when it initializes a new database volume. To preview the homepage and navigation, run the two npm commands on their own. Open EasyServ · API health check

### Try a booking

Register two accounts and use separate browser sessions. With the first account, become a provider and publish a service with availability for today. With the second, request a booking. Accept and mark it complete as the provider, then submit a review as the client.

## Project guide

- frontend/ contains the React app, backend/ contains the PHP API, and database/ contains the MySQL schema and migrations.
- Administrator setup, phpMyAdmin, demo data, and native installation. Setup guide
- API reference · Testing guide · Reconstruction notes

## Author

Adam Marzougui · Computer Science student, Faculty of Sciences of Monastir · 2025–2026
