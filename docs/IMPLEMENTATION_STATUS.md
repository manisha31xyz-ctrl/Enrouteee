# Implementation Status

Snapshot of what is implemented, tested and deployable. Update this file whenever a
capability changes state.

**Build status:** backend `./mvnw clean verify` ✔ · frontend `npm run build` ✔ ·
integration tests 10/10 ✔ (H2, PostgreSQL-compatibility mode).

## Feature status

| # | Capability | Status | Primary code | Verified by |
| --- | --- | --- | --- | --- |
| 1 | Registration, login, JWT access tokens, rotating refresh tokens | ✅ Done | `auth/AuthService`, `security/JwtService` | `AuthFlowIntegrationTest` |
| 2 | Email verification, password reset, resend | ✅ Done | `auth/AuthService`, `notification/NotificationService` | manual / unit |
| 3 | Role model (PASSENGER/DRIVER/BOTH/ADMIN) + method security | ✅ Done | `security/Roles`, `@PreAuthorize` | `AuthFlowIntegrationTest` (ADMIN self-assign → 403) |
| 4 | Profiles, avatar upload, vehicle upsert | ✅ Done | `user/UserService`, `common/storage/StorageService` | manual |
| 5 | Ride publish / search / update / cancel | ✅ Done | `ride/RideService`, `RideController` | `RideBookingIntegrationTest` |
| 6 | Booking (instant-book + request/accept/reject), seat integrity | ✅ Done | `booking/BookingService` | `RideBookingIntegrationTest` |
| 7 | Women-only rides (visibility + booking guard) | ✅ Done | `ride/RideService.search`, `booking/BookingService` | `WomenOnlyMatchingIntegrationTest` |
| 8 | Route optimisation (Dijkstra/A\*), common routes, DBSCAN hotspots | ✅ Done | `route/*`, `route/algorithm/*` | manual |
| 9 | Dynamic pricing with explainable audit trail | ✅ Done | `pricing/PricingService` | manual |
| 10 | Driver reliability scoring with factor breakdown | ✅ Done | `ai/reliability/ReliabilityService` | manual |
| 11 | Conversational AI assistant (controlled tools, no direct DB) | ✅ Done | `ai/assistant/*` | manual |
| 12 | Review fraud detection + rating recomputation | ✅ Done | `review/ReviewFraudDetector`, `ReviewService` | manual |
| 13 | Cancellation policy + compensation records | ✅ Done | `cancellation/CancellationService` | manual |
| 14 | Driver verification workflow + document upload | ✅ Done | `verification/VerificationService` | manual |
| 15 | Live GPS tracking + WebSocket fan-out + share links | ✅ Done | `tracking/TrackingService`, `TrackingWebSocketController` | manual |
| 16 | Safety: emergency contacts, SOS, reports/events | ✅ Done | `safety/SafetyService` | manual |
| 17 | Notifications (email/SMS) with dedup + truthful status | ✅ Done | `notification/NotificationService` | indirect (tests log `email:skipped`) |
| 18 | Ride lifecycle automation (auto-complete, departure reminders) | ✅ Done | `ride/RideLifecycleJob` | manual |
| 19 | Admin: users, verifications, vehicles, rides, bookings, disputes, compensation, review moderation, safety, pricing, analytics, system, audit | ✅ Done | `admin/AdminService`, `AdminController` | manual |
| 20 | Audit trail | ✅ Done | `admin/AuditService` + `audit_logs` | manual |
| 21 | Swagger / OpenAPI | ✅ Done | `config/OpenApiConfig` | `/swagger-ui.html` |
| 22 | Postman collection | ✅ Done | `postman/Enroute.postman_collection.json` | JSON validated |
| 23 | Docker (backend + frontend) + docker-compose (PostGIS, Redis) | ✅ Done | `backend/Dockerfile`, `frontend/Dockerfile`, `docker-compose.yml` | `docker build` in CI |
| 24 | CI pipeline | ✅ Done | `.github/workflows/ci.yml` | — |
| 25 | Database migrations (Flyway) | ✅ Done | `db/migration/V1__init.sql`, `db/postgis/V2__postgis.sql` | startup validate |
| 26 | Integration tests | ✅ Done (10 tests, 3 suites) | `src/test/java/com/enroute/*` | `./mvnw verify` |
| 27 | Frontend (React + Vite) | ✅ Pre-existing | `frontend/src/**` | `npm run build` |

## Optional integrations (provider-gated)

These are wired behind configuration and degrade gracefully when set to `none`. No
outbound call is made and no fake data is produced.

| Integration | Config flag | Fallback |
| --- | --- | --- |
| Maps / routing | `MAPS_PROVIDER` (`osrm`) | offline haversine estimate |
| Traffic | `TRAFFIC_PROVIDER` | static speed assumption |
| SMS | `SMS_PROVIDER` | notification recorded as `SKIPPED_NOT_CONFIGURED` |
| Payments | `PAYMENT_PROVIDER` | payment intent recorded without charge |
| LLM | `LLM_PROVIDER` (`openai`) | rule-based intent parser |
| Redis | `REDIS_ENABLED` | in-memory Caffeine cache + rate limiter |
| PostGIS | `POSTGIS_ENABLED` | plain lat/lng columns + haversine distance |

## Known gaps / follow-ups

- Frontend has **no UI** yet for safety, live tracking, assistant, reliability, route
  planning, pricing, driver verification and the entire admin area — the backend APIs
  exist and are documented; see [FRONTEND_BACKEND_INTEGRATION.md](FRONTEND_BACKEND_INTEGRATION.md).
- Test coverage is focused on auth, booking/seat-integrity and women-only matching.
  Admin, safety, tracking and the assistant are exercised manually, not by automated tests.
- Email/SMS/payment providers are integration stubs selected by config; a production
  deployment must supply real credentials.
- Rate limiting is in-memory (per instance); a multi-instance deployment should back it
  with Redis.
