# Changelog

## 1.0.0 - 2026-12-20

First public release of EasyServ, a local services marketplace. Live site: https://mazougy.github.io/Easyserv/

### Features
- Clients search services by city, category, provider or price, request a booking for an available day, and review completed work.
- Providers publish listings with photos and weekly availability, accept or reject requests, and can book other providers.
- Administrators manage users, listings, bookings and reviews, including bans and removals.

### Highlights
- Registration and profile forms are checked in the browser and on the API: letters-only names, valid email, Tunisian phone numbers, and a dropdown of the 24 Tunisian governorates.
- Animated homepage with a typing title, a rotating tagline, a simpler "How it works" section and smooth button, image and logo effects.
- Photos are resized in the browser before upload and cached by the browser.
- Frontend published on GitHub Pages; PHP API and MySQL 8.4 on Railway. The API creates its tables automatically on an empty database.

### Notes
- Create the first administrator with `php bin/create-admin.php` inside the API container (see docs/SETUP.md).
