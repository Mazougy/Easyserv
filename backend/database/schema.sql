-- Import into a selected, empty MySQL 8.4 database.
SET NAMES utf8mb4;

CREATE TABLE users (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    name VARCHAR(50) NOT NULL,
    prenom VARCHAR(50) NOT NULL,
    email VARCHAR(254) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    phone VARCHAR(30) DEFAULT NULL,
    city VARCHAR(100) DEFAULT NULL,
    role ENUM('client', 'provider', 'admin') NOT NULL DEFAULT 'client',
    bio TEXT,
    profile_image VARCHAR(255) DEFAULT NULL,
    is_banned BOOLEAN NOT NULL DEFAULT FALSE,
    session_version INT UNSIGNED NOT NULL DEFAULT 0,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY users_email (email),
    UNIQUE KEY users_profile_image (profile_image)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE services (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    user_id INT UNSIGNED NOT NULL,
    title VARCHAR(150) NOT NULL,
    description TEXT NOT NULL,
    category VARCHAR(80) NOT NULL,
    price DECIMAL(10, 2) DEFAULT NULL,
    city VARCHAR(100) NOT NULL,
    location_1 VARCHAR(200) DEFAULT NULL,
    location_2 VARCHAR(200) DEFAULT NULL,
    image_path VARCHAR(255) DEFAULT NULL,
    contact_phone VARCHAR(30) DEFAULT NULL,
    whatsapp_url VARCHAR(400) DEFAULT NULL,
    facebook_url VARCHAR(400) DEFAULT NULL,
    instagram_url VARCHAR(400) DEFAULT NULL,
    deleted_at TIMESTAMP NULL DEFAULT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY services_owner_pair (id, user_id),
    KEY services_provider_list (user_id, deleted_at, id),
    KEY services_category (category, deleted_at),
    KEY services_city (city, deleted_at),
    KEY services_price (price, deleted_at),
    KEY services_cover (image_path),
    CONSTRAINT services_owner FOREIGN KEY (user_id) REFERENCES users (id),
    CONSTRAINT services_price_valid CHECK (price >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE service_images (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    service_id INT UNSIGNED NOT NULL,
    image_path VARCHAR(255) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY service_images_path (image_path),
    KEY service_images_list (service_id, id),
    CONSTRAINT service_images_service FOREIGN KEY (service_id) REFERENCES services (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE service_availability (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    service_id INT UNSIGNED NOT NULL,
    day_name ENUM('Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday') NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY service_availability_range (service_id, day_name, start_time, end_time),
    CONSTRAINT service_availability_service FOREIGN KEY (service_id) REFERENCES services (id) ON DELETE CASCADE,
    CONSTRAINT service_availability_hours CHECK (start_time >= '00:00:00' AND end_time <= '23:59:00' AND start_time < end_time)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE bookings (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    service_id INT UNSIGNED NOT NULL,
    client_id INT UNSIGNED NOT NULL,
    provider_id INT UNSIGNED NOT NULL,
    booking_date DATE NOT NULL,
    status ENUM('pending', 'accepted', 'rejected', 'completed') NOT NULL DEFAULT 'pending',
    provider_notified BOOLEAN NOT NULL DEFAULT FALSE,
    client_notified BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY bookings_relationship (id, service_id, client_id, provider_id),
    KEY bookings_client_list (client_id, id),
    KEY bookings_provider_list (provider_id, id),
    KEY bookings_service_provider (service_id, provider_id),
    KEY bookings_request (service_id, client_id, booking_date, status),
    CONSTRAINT bookings_service_owner FOREIGN KEY (service_id, provider_id) REFERENCES services (id, user_id),
    CONSTRAINT bookings_client FOREIGN KEY (client_id) REFERENCES users (id),
    CONSTRAINT bookings_distinct_users CHECK (client_id <> provider_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE reviews (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    booking_id INT UNSIGNED NOT NULL,
    service_id INT UNSIGNED NOT NULL,
    client_id INT UNSIGNED NOT NULL,
    provider_id INT UNSIGNED NOT NULL,
    rating TINYINT UNSIGNED NOT NULL,
    comment TEXT NOT NULL,
    deleted_at TIMESTAMP NULL DEFAULT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY reviews_once_per_booking (booking_id),
    KEY reviews_booking_relationship (booking_id, service_id, client_id, provider_id),
    KEY reviews_service (service_id, deleted_at, id),
    KEY reviews_provider (provider_id, deleted_at, id),
    CONSTRAINT reviews_booking FOREIGN KEY (booking_id, service_id, client_id, provider_id)
        REFERENCES bookings (id, service_id, client_id, provider_id),
    CONSTRAINT reviews_rating_valid CHECK (rating BETWEEN 1 AND 5)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
