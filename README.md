# EasyServ

**A local service marketplace connecting clients with service providers.**

EasyServ is a web application developed as part of a university project at the Faculty of Sciences of Monastir.

It allows clients to discover local services, request bookings, and leave reviews. Providers can publish services and manage booking requests, while administrators monitor and moderate the platform.

## Features

- **User accounts:** Registration, login, and profile management.
- **Provider accounts:** Become a provider and publish services.
- **Service management:** Create, update, delete, and browse services.
- **Service images:** Upload profile and service photos.
- **Availability:** Define weekly working hours.
- **Booking system:** Request, accept, reject, and manage bookings.
- **Reviews:** Rate services and leave comments.
- **Admin dashboard:** Monitor users, services, bookings, and reviews.
- **Moderation:** Ban users and remove inappropriate services or reviews.

Providers can also book services offered by other providers.

## Technologies

| Frontend | Backend | Database |
|---|---|---|
| React | PHP | MySQL |
| JavaScript | REST API | phpMyAdmin |
| CSS | PDO | |

**Other tools:** Postman, Visual Studio Code, Git, and GitHub.

## Architecture

```text
React Frontend
      |
   HTTP / JSON
      |
  PHP REST API
      |
   PDO / SQL
      |
  MySQL Database
```

## Getting Started

### Requirements

- Docker
- Docker Compose v2
- Node.js 20.19+ 

### 1. Clone the repository

```bash
git clone <your-repository-url>
cd EasyServ
```

### 2. Configure environment variables

```bash
cp .env.example .env
```

Open `.env` and configure:

- `DB_PASSWORD`
- `MYSQL_ROOT_PASSWORD`
- `JWT_SECRET`

Generate secure secret values using:

```bash
openssl rand -hex 32
```

### 3. Start the backend and database

```bash
docker compose up -d --build --wait
```

Check the API:

```bash
curl http://127.0.0.1:8000/api/health
```

### 4. Start the frontend

```bash
npm --prefix frontend ci
npm --prefix frontend run dev
```

Open the application:

**http://localhost:5173**

### 5. Access phpMyAdmin

```bash
docker compose --profile admin up -d phpmyadmin
```

Open:

**http://localhost:8080**

Use the database credentials configured in `.env`.

## Create an Administrator

Create an administrator account using:

```bash
docker compose exec api php bin/create-admin.php admin@example.test Admin EasyServ
```

The command creates an administrator account. Follow its password input instructions.

## Demo Workflow

1. Register a user account.
2. Become a provider.
3. Publish a service.
4. Log in as another client.
5. Request a booking.
6. Accept or reject the booking as the provider.
7. Complete the booking and submit a review.
8. Log in as administrator to monitor the platform.

## Project Structure

```text
EasyServ/
├── frontend/       # React application
├── backend/        # PHP REST API
├── database/       # MySQL schema and migrations
├── docs/           # API and testing documentation
├── resources/      # Project references
├── .env.example
├── .gitignore
└── README.md
```

## Documentation

- [Reconstruction Notes](RECONSTRUCTION_NOTES.md)
- [API Documentation](docs/API.md)
- [Testing Guide](docs/TESTING.md)

## Author

**Adam Marzougui**

Computer Science Student  
Faculty of Sciences of Monastir  
Academic Year: 2025–2026

---

*EasyServ: Making local services easier to find and book.*
