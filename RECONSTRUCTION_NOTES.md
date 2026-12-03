# EasyServ reconstruction notes

## Reference inventory

| Material in the local `resources/` directory | Evidence used |
| --- | --- |
| `EasyServ.pptx.pdf`, 10 slides | Local micro-service marketplace, product backlog on slides 3–4, sprint matrix on slide 5, React → PHP REST with JWT → MySQL on slides 6 and 10, actor workflows and roadmap on slides 7–9. |
| `Video Project 2.mp4`, 3:59 | Homepage and login, provider dashboard, service publication with photos and availability, marketplace and service details, client and provider bookings, review submission, and admin sections. |
| `Video Project 3.mp4`, 1:46 | Second walkthrough of the service form, booking, acceptance and reviews, account profile, and admin dashboard with Users, Services, Bookings, and Reviews tabs. |
| `01-register-success.png`, `02-login-success.png`, `03-get-profile.png`, `04-update-profile.png`, `05-profile-after-update.png`, `06-become-provider.png`, `Layer 1.png` | Postman and API-development evidence for registration, login, profile edits, and provider conversion. |
| `08-users-structure.png`, `08-users-structure(1).png`, `09-users-data.png` | phpMyAdmin structure for the original user table and evidence that account data was persisted. |
| `image.png`, `login.png`, `addservice1.png`, `booking0.png`, `booking.png`, `Screenshot 2026-04-21 182613.png` | Homepage, login, provider workbench, booking form, client history, and administrative dashboard layouts. |
| `class.png`, `plantuml.png`, `plantuml(1).png`, `sequenceCreateService.png` | Entities and relationships, profile update sequence, and provider service submission sequence. |
| `logo.png`, `provider.png`, `user-2.png`, `admin.png` | EasyServ emblem and illustrated actor portraits. The dashboard screenshot has a separate filename listed above. |

There is one supplied presentation. The backlog slide headers say 18 stories and 40 days, the visible tables contain US-01 through US-14, and the sprint matrix footer reports 14 stories and 30 days. Its four sprint rows add up to 33 days. There is no source SQL dump or second deck in the supplied materials.

## Recovered requirements and agreed sprint organization

| Agreed sprint | Recovered requirements |
| --- | --- |
| 1 · User Management | US-01 registration, US-02 JWT sign-in, US-03 profile management, and US-04 provider onboarding. Add the requested photo upload. New users are clients and a provider retains client capabilities. |
| 2 · Service Management | US-05 create listings, US-06 edit and delete, US-07 photos, US-08 weekly availability, and US-09 service discovery. Includes price, city, contact details, and provider search. |
| 3 · Booking Management | US-10 date-based booking requests and US-11 provider decisions, with client and provider histories and authorization for each. Providers can book other providers' listings. |
| 4 · Reviews and Administration | US-12 post-service reviews and US-13 provider reputation. Recreate the observed moderation dashboard, user bans, service removal, and review removal. Administrators have a separate role. |

The deck assigns US-05 to S1 and describes a four-week roadmap of architecture, identity/catalog, booking, and refinement. This reconstruction follows the agreed sprint table above. US-14 names dispute resolution and the actor slide mentions it. The recordings show platform monitoring and moderation, which are the administrative scope requested here. The actor slide also mentions proximity and rating filters. The brief specifies city-based discovery, and public provider ratings supply the trust information.

## Main pages and original workflows

- Public homepage and marketplace, service details with photo gallery and contact links, plus public provider information.
- Login, registration, account/profile editing, and provider setup.
- Provider dashboard with service list on the left and the add form on the right, plus dedicated My Services, add, and edit routes.
- Client booking history and provider incoming bookings, with status cards, booking details, and in-app updates.
- Review form reached from client history and review/rating summary on service and provider views.
- Administrative Dashboard, Users, Services, Bookings, and Reviews tabs. The dashboard shows four counts and the section views use compact tables.

## Data recovered from screenshots and diagrams

| Entity | Fields and relationships |
| --- | --- |
| `users` | `id`, `name` (last name), `prenom` (first name), `email`, `password_hash`, `phone`, `city`, `role`, `bio`, `created_at`. A provider is a user who owns services. |
| `services` | `user_id` is the provider, with `title`, `description`, `category`, `price`, `city`, `location_1`, `location_2`, `image_path`, `contact_phone`, `whatsapp_url`, `facebook_url`, `instagram_url`, and `created_at`. |
| `service_images` | Many photos per service, with `service_id`, `image_path`, and `created_at`. |
| `service_availability` | Many weekly ranges per service, with `service_id`, `day_name`, `start_time`, `end_time`, and `created_at`. |
| `bookings` | `service_id`, `client_id`, `provider_id`, `booking_date`, `status`, `provider_notified`, `client_notified`, and `created_at`. The original statuses are `pending`, `accepted`, and `rejected`. |
| `reviews` | One review per booking, with `booking_id`, `service_id`, `client_id`, `provider_id`, `rating`, `comment`, and `created_at`. The supplied class diagram cuts off the lower part of this entity. The brief supplies the remaining fields and uniqueness rule. |

## Design observations

- The public homepage uses a navy background with a blue gradient, a rounded blue hero panel, the cream EasyServ emblem, and a warm illustration of local tradespeople. The requested headline replaces the original animated EasyServ text. The illustration is extracted as a standalone asset from the homepage reference.
- The original login uses a centered dark panel, the emblem, compact inputs, and a solid blue submit button. The provider workbench and service detail screen use two columns and nested panels. Booking cards show a category, status, and grouped metadata. The dashboard presents four equal statistic cards above section tables.
- Dark mode is the default in the references. The sun/moon control is visible across the recordings. The reconstructed light palette and small-screen stacking are interpretations.

## Assumptions where source details are missing

- The recording uses a date picker even though US-10 describes a time slot. Bookings select a calendar date matching a published weekday and show the provider's time ranges. The local calendar uses `Africa/Tunis` by default. Prices are in Tunisian dinars and an empty price displays “Price on request,” as shown in the recording.
- The recordings allow reviews on accepted bookings. The current brief requires completed bookings. The clean schema includes `completed` and a migration extends the legacy status enum. Only the assigned provider can mark an accepted booking complete, on or after the booked calendar date. Existing accepted bookings retain their current status when migrated.
- The city suggestions include visible Monastir locations and accept other city names. Homepage categories combine the brief's group names with specialties seen in the recording. Published listings provide the live city and additional category choices. The homepage features the three newest published services.
- The recovered user schema gains a relative profile-image path, a ban flag, and a session version for revoking tokens on ban. Listings and reviews gain a removal timestamp. Removed listings stay in booking history, and a moderated review stops contributing to public ratings. Provider reputation includes visible reviews from completed bookings across that provider's listings.
- The original source, exact frontend styles and mobile layouts, complete production data, and auth/API contracts beyond the examples were unavailable. Authenticated routes derive account identity from the JWT and the current database record.
- The reference directory stays local. The application uses optimized copies of the EasyServ emblem, the actor illustrations, and the isolated homepage illustration.
