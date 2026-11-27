# Development Log

Chronological record of the work done on this repository. Newest entries at the bottom.

## Phase 0 — Repository reconnaissance

- Confirmed the layout: `frontend/` (React 18 + Vite), `backend/` (Spring Boot 3.4.5,
  Java 21, Maven wrapper), `reference/` (design mockups), spec at `prompt/`.
- Read the API contract in `BACKEND_INTEGRATION.md` and `frontend/src/services/endpoints.js`.
- Established that the backend is a **modular monolith** under `com.enroute.*` and that
  the frontend contract is **unversioned `/api/*`** — new work must not change those paths.

## Frontend

- React app audited, moved into `frontend/`, wired against `/api` with a token-aware
  Axios client (401 → refresh → retry). See `PROGRESS.md` for the phase-by-phase list.
- Production build produces `frontend/dist/`.

## Backend — core platform

- Auth & security: JWT access tokens, SHA-256-hashed rotating refresh tokens, BCrypt,
  email verification + password reset tokens, rate limiting filter, role model.
- Users/profiles/avatars/vehicles; storage abstraction.
- Rides: publish/search/update/cancel, popularity, lookups, optimistic locking (`@Version`).
- Bookings: instant-book and request/accept/reject, seat integrity, cancellation with
  seat restore.
- Route planning (Dijkstra/A\*), DBSCAN hotspots, common routes, feedback.
- Pricing with explainable `pricing_history`.
- Reviews with heuristic fraud detection and rating recomputation.
- Cancellation policy + compensation records.
- Notifications (email/SMS) with `dedup_key` and truthful status.
- AI assistant (intent parser + controlled tools) and driver reliability.
- Swagger/OpenAPI, Caffeine cache, Actuator, scheduling, async.

## Backend — this session

### Women-only matching
- Plumbing for `gender` on the user profile and `womenOnly` on rides.
- Search hides women-only rides from ineligible viewers; booking is rejected (`403`).

### Live tracking
- Driver GPS ingestion, per-ride `TrackingSession`, hashed share links, offline ETA
  (haversine, explicitly labelled), retention/cleanup job.
- STOMP WebSocket endpoint `/ws`, topic `/topic/ride/{rideId}`, subscription authoriser.

### Safety
- Emergency contacts (max 10), SOS workflow with real per-recipient notification status,
  incident reports, user + admin event listings.

### Admin module
- `AdminService` + `AdminController` (`/api/admin`, class-level `@PreAuthorize("hasRole('ADMIN')")`).
- Analytics from real counts, user management, driver/vehicle verification, ride
  monitoring + admin cancel (with passenger notification), booking oversight, dispute
  resolution, compensation management, review moderation, safety monitoring, pricing
  config, JVM/system status, audit-log listing.
- Added the paged/count repository queries the admin layer needed.
- Added `ReviewService.recalculateRating(userId)` for moderation.

### Ride lifecycle automation
- `RideLifecycleJob`: auto-completes stale rides (promoting confirmed bookings) and
  sends departure reminders, each with dedup keys; independent try/catch per pass.
- `AppProperties.Rides` extended with `autoCompleteHours` and `reminderLead`; wired to
  `enroute.rides.*` config.

### Tests
- Added `ApiTestSupport` (Spring Boot + MockMvc harness with register/login helpers).
- `AuthFlowIntegrationTest` (6), `RideBookingIntegrationTest` (3),
  `WomenOnlyMatchingIntegrationTest` (1).
- Fixed an H2 incompatibility: `year` is reserved in H2 (not in PostgreSQL), so the test
  JDBC URL now sets `NON_KEYWORDS=YEAR`. Result: **10/10 tests pass**.

### Deliverables
- Docs: `ARCHITECTURE.md`, `DATABASE.md`, `API_DOCUMENTATION.md`,
  `FRONTEND_BACKEND_INTEGRATION.md`, `IMPLEMENTATION_STATUS.md`, `DEVELOPMENT_LOG.md`,
  `AGENT_HANDOVER.md`.
- Root `README.md` and `.env.example`.
- Docker: `backend/Dockerfile`, `frontend/Dockerfile` + `nginx.conf`, `docker-compose.yml`
  (PostGIS + Redis + backend + nginx frontend).
- CI: `.github/workflows/ci.yml` (backend verify, frontend build, docker build).
- Postman: `postman/Enroute.postman_collection.json`.
