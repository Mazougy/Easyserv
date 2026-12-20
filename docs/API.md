# EasyServ REST API

The development base URL is `http://127.0.0.1:8000/api`. Use JSON for requests and responses. Protected endpoints expect `Authorization: Bearer <token>`, using the token from login. Postman can store the base URL and token in local environment variables.

```json
{
  "success": true,
  "message": "Operation completed successfully.",
  "data": {}
}
```

Errors use `success: false`, a user-facing message, and `data: null`. Authentication errors can also include a `code`. The API uses 201 for creation, 204 for allowed OPTIONS requests, 400 for malformed JSON, 401 for missing or invalid credentials, 403 for prohibited actions, 404 for unavailable records, 409 for conflicts, 413 for oversized uploads, 415 for unsupported content types, and 422 for invalid fields.

## Accounts

| Method and path | Access and request |
| --- | --- |
| `GET /health` | Public MySQL connectivity check |
| `POST /auth/register` | Public. Send `name` (last name), `prenom` (first name), `email`, `password`, `phone` (a Tunisian number, stored as `+216 XX XXX XXX`) and `city` (one of the 24 Tunisian governorates from `GET /catalog`). Names accept letters only. |
| `POST /auth/login` | Public. Send `email` and `password`. Returns `token` and `user`. |
| `GET /auth/me` | Signed-in user |
| `POST /auth/logout` | Signed-in user. Revokes issued tokens for this account. |
| `GET /profile` | Client or provider |
| `PUT /profile` | Client or provider. Send the name, email, Tunisian phone, governorate, and optional bio fields. |
| `POST /profile/photo` | Client or provider. Send a multipart file in `photo`. |
| `POST /profile/become-provider` | Client setup with `bio`. A provider retains client access. |
| `GET /providers/{id}` | Public provider profile and rating summary |

## Services

| Method and path | Access and request |
| --- | --- |
| `GET /catalog` | Public category and city choices |
| `GET /services` | Public. Filters include `title`, `provider`, `category`, `city`, `min_price`, `max_price`, and `provider_id`. |
| `GET /services/{id}` | Public listing, gallery, schedule, and rating summaries |
| `GET /services/{id}/reviews` | Public reviews for this listing |
| `GET /provider/services` | Provider's published listings |
| `GET /provider/services/{id}` | Owning provider's editable record |
| `POST /provider/services` | Provider creates a listing. |
| `PUT /provider/services/{id}` | Owning provider edits a listing. |
| `DELETE /provider/services/{id}` | Owning provider removes a listing from the marketplace. |

Service creation and edits accept JSON. To upload files in the same operation, use `multipart/form-data` with the JSON in the text field `payload` and the photos in repeated `images[]` file fields. For edits, pass the IDs of photos to remove in `remove_image_ids` and send the updated weekly schedule in `availability`. JPG, PNG, and WebP photos have a 4 MB limit per image. Services can contain up to six photos. The API returns relative image paths to use under `/uploads/` on the API origin.

```json
{
  "title": "Furniture repair",
  "description": "Repair chairs and small household furniture.",
  "category": "Home Repair",
  "price": "45.00",
  "city": "Monastir Centre",
  "location_1": "Near the city centre",
  "location_2": null,
  "contact_phone": "+216 22 123 456",
  "whatsapp_url": null,
  "facebook_url": null,
  "instagram_url": null,
  "availability": [
    { "day_name": "Monday", "start_time": "09:00", "end_time": "17:00" }
  ]
}
```

Set `price` to `null` for price on request. Paginated endpoints accept `page` and `per_page` and return `items`, `page`, `per_page`, and `total`.

## Bookings and reviews

| Method and path | Access and request |
| --- | --- |
| `GET /bookings?view=sent` | Client or provider's requests |
| `GET /bookings?view=received` | Requests for the provider's services |
| `GET /bookings/{id}` | Either participant |
| `POST /bookings` | Client or provider. Send `service_id` and `booking_date` as `YYYY-MM-DD`. |
| `PATCH /bookings/{id}/status` | Assigned provider. Send `status` with `accepted`, `rejected`, or `completed`. |
| `POST /bookings/{id}/review` | Booking client. Send an integer `rating` from 1 to 5 and a `comment` for a completed booking. |
| `GET /notifications` | Client or provider's latest unread booking updates |
| `PUT /notifications/{id}` | Recipient dismisses the booking update. Send the observed `status`. |

A pending booking can be accepted or rejected. Completion requires acceptance and is available on or after the booking date. Booking a listing requires an available weekday and a different provider. Each completed booking supports one review.

## Administration

All of these routes require an administrator account.

| Method and path | Request or response |
| --- | --- |
| `GET /admin/dashboard` | Total stored accounts, services, bookings, and reviews |
| `GET /admin/{users\|services\|bookings\|reviews}` | Paginated records. Users and services support `search`. |
| `GET /admin/{users\|services\|bookings\|reviews}/{id}` | Individual record |
| `PATCH /admin/users/{id}/ban` | Send Boolean `is_banned` to ban or unban a user. |
| `DELETE /admin/services/{id}` | Hide a listing from the public marketplace. |
| `DELETE /admin/reviews/{id}` | Hide a review and exclude it from public rating summaries. |
