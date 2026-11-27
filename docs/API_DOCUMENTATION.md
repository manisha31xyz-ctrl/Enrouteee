# API Documentation

Base URL: `http://localhost:8080` (configurable via `PUBLIC_BASE_URL`).
All business endpoints live under **`/api`** (unversioned, matching the frontend
contract in `frontend/src/services/endpoints.js`).

Interactive docs:
- OpenAPI JSON — `GET /api/docs`
- Swagger UI — `GET /swagger-ui.html`

**Authentication.** Most endpoints require a bearer access token:
`Authorization: Bearer <accessToken>`. Endpoints marked *public* below do not.
Errors use a common shape:

```json
{ "status": 400, "message": "Validation failed", "errors": { "email": "must be a well-formed email address" } }
```

Import `postman/Enroute.postman_collection.json` for a runnable, token-capturing set.

---

## Authentication — `/api/auth` (public)

| Method | Path | Description |
| --- | --- | --- |
| POST | `/register` | Create an account; returns `token`, `refreshToken`, `user` (`201`) |
| POST | `/login` | Authenticate; returns a token pair |
| POST | `/refresh` | Rotate a refresh token into a new pair |
| POST | `/logout` | Revoke all refresh tokens for the caller |
| POST | `/verify-email?token=` | Confirm an email address |
| POST | `/resend-verification` | Resend the verification email (`{ "email": "..." }`) |
| POST | `/forgot-password` | Request a reset link (`{ "email": "..." }`) |
| POST | `/reset-password` | Reset using a token (`{ "token": "...", "password": "..." }`) |

`RegisterRequest`: `fullName`, `email`, `password` (8–72 chars), `phone?`,
`role` ∈ `PASSENGER | DRIVER | BOTH` (self-assigning `ADMIN` is rejected).

## Users — `/api/users`

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET | `/me` | user | Current profile |
| PUT | `/me` | user | Update profile (name, phone, bio, gender, …) |
| POST | `/me/avatar` | user | Upload avatar (`multipart/form-data`, field `file`) |
| PUT | `/me/vehicle` | DRIVER/BOTH | Create or update the caller's vehicle |

## Rides — `/api/rides`

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET | `/` | public* | Search scheduled rides (paged). Query: `from`, `to`, `date`, `seats`, `instantBook`, `maxPrice`, `sort`, `page`, `size` |
| GET | `/{id}` | public | Single ride |
| POST | `/` | DRIVER/BOTH | Publish a ride |
| PUT | `/{id}` | DRIVER/BOTH | Update an owned ride |
| DELETE | `/{id}` | DRIVER/BOTH | Cancel an owned ride |
| GET | `/my` | DRIVER/BOTH | Rides published by the caller (with bookings) |
| GET | `/popular` | public | Popular aggregated routes |
| GET | `/cities` | public | Distinct origin/destination cities |
| GET | `/vehicle-types` | public | Distinct vehicle types |

\* Search applies **women-only visibility**: rides flagged `womenOnly` are hidden from
viewers who are not women and cannot be booked by them (`403`).

## Bookings — `/api/bookings`

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| POST | `/` | user | Create a booking. `InstantBook` rides confirm immediately; otherwise `PENDING` |
| GET | `/my` | user | Caller's bookings |
| GET | `/{id}` | user | Booking detail (participant only) |
| PATCH | `/{id}/accept` | DRIVER/BOTH | Accept a pending request |
| PATCH | `/{id}/reject` | DRIVER/BOTH | Reject a pending request |
| PATCH | `/{id}/cancel` | user | Cancel; restores seats and applies the cancellation policy |

## Reviews — `/api/reviews`

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| POST | `/` | user | Submit a rating/review after a ride (runs fraud detection) |
| GET | `/user/{userId}` | public | Public reviews received by a user |

## Routes — `/api/routes`

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| POST | `/plan` | user | Plan a route (Dijkstra/A\*) → options with legs, distance, ETA, explanation |
| GET | `/common` | public | Most common aggregated routes |
| GET | `/hotspots` | public | DBSCAN-clustered pickup/drop-off hotspots |
| POST | `/feedback` | user | Submit route feedback for a ride |
| GET | `/rides/{rideId}/feedback` | user | Feedback for a ride |

## Pricing — `/api/pricing`

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| POST | `/estimate` | user | Price estimate (base + demand + route adjustments, bounded) |
| GET | `/rides/{rideId}` | user | Pricing detail for a ride |

## Drivers / verification — `/api/drivers`

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET | `/me` | DRIVER/BOTH | Driver profile |
| PUT | `/me` | DRIVER/BOTH | Update driver profile |
| GET | `/me/documents` | DRIVER/BOTH | List uploaded documents |
| POST | `/me/documents` | DRIVER/BOTH | Upload a document (`multipart/form-data`, field `file`) |
| POST | `/me/submit` | DRIVER/BOTH | Submit for verification |
| GET | `/me/history` | DRIVER/BOTH | Verification history |

## Safety — `/api/safety`

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET | `/contacts` | user | List emergency contacts |
| POST | `/contacts` | user | Add a contact (max 10) |
| PUT | `/contacts/{id}` | user | Update a contact |
| DELETE | `/contacts/{id}` | user | Delete a contact |
| POST | `/sos` | user | Trigger SOS; notifies all contacts, records a `SafetyEvent` with real per-recipient status |
| POST | `/report` | user | Submit a safety/incident report |
| GET | `/events` | user | Caller's safety events |
| GET | `/events/all` | ADMIN | All safety events (paged view) |

## Live tracking — `/api/tracking`

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| POST | `/rides/{rideId}/location` | DRIVER/BOTH | Publish a GPS point; also broadcast over WebSocket `/topic/ride/{rideId}` |
| GET | `/rides/{rideId}` | participant | Live tracking state + ETA |
| POST | `/rides/{rideId}/start` | DRIVER/BOTH | Mark ride `IN_PROGRESS` |
| POST | `/rides/{rideId}/complete` | DRIVER/BOTH | Mark ride `COMPLETED`; revokes tracking + share links |
| POST | `/rides/{rideId}/share` | participant | Create/rotate a temporary share link |
| DELETE | `/rides/{rideId}/share` | participant | Revoke the share link |
| GET | `/share/{token}` | public | Read-only shared view (no account) |

**WebSocket:** STOMP over `/ws` (with SockJS fallback). Destination prefix `/app`;
topics `/topic/ride/{rideId}`. A valid access token must be presented on connect.

## AI — `/api/ai`

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| POST | `/assistant/chat` | user | Conversational assistant (`{ "message": "..." }`) → reply + tool results + conversation id |
| GET | `/assistant/conversations` | user | Caller's conversations |
| GET | `/assistant/conversations/{id}` | user | Conversation detail with messages |
| DELETE | `/assistant/conversations/{id}` | user | Delete a conversation |
| GET | `/reliability/me` | user | Caller's reliability score + factor breakdown |
| GET | `/reliability/{driverId}` | user | A driver's reliability score |

## Support — `/api/contact` (public)

| Method | Path | Description |
| --- | --- | --- |
| POST | `/` | Submit the support contact form (`name`, `email`, `subject`, `message`) |

## Admin — `/api/admin` (ADMIN only)

Enforced with a controller-level `@PreAuthorize("hasRole('ADMIN')")`.

| Method | Path | Description |
| --- | --- | --- |
| GET | `/analytics` | Platform analytics (users, rides, bookings, revenue, verifications, reviews, safety) |
| GET | `/system` | JVM/runtime status + which providers are configured |
| GET | `/users` | List/filter users (`role`, `q`, paged) |
| GET | `/users/{userId}` | User detail |
| PUT | `/users/{userId}` | Update role / active flag |
| GET | `/verifications` | Driver verifications by status (paged) |
| POST | `/verifications/{driverId}/decision` | Approve/reject (`{ "approve": true, "note": "..." }`) |
| POST | `/verifications/{driverId}/suspend` | Suspend a driver (`{ "reason": "..." }`) |
| GET | `/vehicles` | Vehicles by verified flag (paged) |
| POST | `/vehicles/{vehicleId}/verify` | Set vehicle verification (`{ "verified": true }`) |
| GET | `/rides` | Rides by status (paged) |
| POST | `/rides/{rideId}/cancel` | Cancel a ride; cancels active bookings and notifies passengers |
| GET | `/bookings` | Bookings by status (paged) |
| GET | `/cancellations/disputes` | Disputed cancellations |
| POST | `/cancellations/{cancellationId}/resolve` | Resolve a dispute (`{ "upheld": true, "note": "..." }`) |
| GET | `/compensations` | Compensation records (paged) |
| PATCH | `/compensations/{compensationId}` | Update compensation status |
| GET | `/reviews` | Reviews by moderation status (paged) |
| GET | `/reviews/flagged` | Reviews pending moderation |
| POST | `/reviews/{reviewId}/moderate` | Approve/hide a review; recomputes the target's rating |
| GET | `/safety-events` | Safety events (paged) |
| GET | `/pricing` | Active pricing configuration |
| GET | `/audit-logs` | Audit log (paged) |

## Operational endpoints

| Path | Description |
| --- | --- |
| `GET /actuator/health` | Liveness/readiness (details exposed when authorised) |
| `GET /actuator/info` | Build/app info |
