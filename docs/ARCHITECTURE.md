# Architecture

Enroute is a **modular monolith**: one Spring Boot application, one deployable jar,
organised internally into feature-aligned packages under `com.enroute.*`. Each module
owns its entities, repositories, services and controllers; cross-module collaboration
happens through service calls, never through direct repository access from another
module's controller.

```
┌────────────────────────────┐        ┌───────────────────────────────┐
│  React 18 + Vite frontend  │  REST  │  Spring Boot 3.4 backend      │
│  (nginx in production)     │◀──────▶│  Java 21, Maven               │
│                            │  WS    │                               │
└────────────────────────────┘        └───────────────┬───────────────┘
                                                      │
                        ┌──────────────┬──────────────┼──────────────┬──────────────┐
                        ▼              ▼              ▼              ▼              ▼
                  PostgreSQL     PostGIS (opt.)    Redis (opt.)   SMTP (opt.)   LLM / Maps /
                  + Flyway                                          SMS / Payments
```

## Backend module map (`backend/src/main/java/com/enroute`)

| Package | Responsibility |
| --- | --- |
| `auth` | Registration, login, JWT access tokens, hashed rotating refresh tokens, email verification, password reset |
| `security` | Spring Security config, JWT filter/service, rate limiting, `Roles` (role → authorities), `SecurityUtils` |
| `user` | Profile, avatar upload, vehicle (driver car), user repository |
| `verification` | Driver profiles, document upload, verification workflow + history |
| `ride` | Publish / search / update / cancel rides, `RideLifecycleJob` scheduler |
| `booking` | Seat reservation, accept/reject/cancel, price snapshot |
| `cancellation` | Cancellation policy evaluation, compensation records, payment intents |
| `pricing` | Formula-based dynamic pricing + audit trail (`pricing_history`) |
| `route` | Route planning (Dijkstra/A*), DBSCAN hotspots, common routes, route feedback |
| `review` | Ratings, review fraud detection (`ReviewFraudDetector`), rating recomputation |
| `ai.assistant` | Conversational assistant: intent parsing + controlled tool invocation |
| `ai.reliability` | Driver reliability scoring with factor breakdown |
| `tracking` | Driver GPS ingestion, live-tracking sessions, WebSocket fan-out, share links |
| `safety` | Emergency contacts, SOS, safety reports/events |
| `notification` | Email/SMS dispatch with dedup keys, support contact form |
| `admin` | Admin-only management + analytics + audit log + system status |
| `common` | Enums, base entities, exceptions/handlers, `ApiMapper`, storage, geo/hash utils |
| `config` | `AppProperties` (typed config), OpenAPI, Web MVC, WebSocket |
| `integration` | Provider abstractions: `LlmProvider`, `MapsProvider` (+ Noop / real impls) |

## Cross-cutting concerns

- **Authentication** — stateless JWT. `JwtAuthenticationFilter` validates the access
  token and populates the `SecurityContext`. Access tokens are short-lived (default 15m);
  refresh tokens are opaque random strings stored as **SHA-256 hashes** and rotated on use.
- **Authorisation** — role-based. `Roles.effective(role)` expands a stored role into
  Spring authorities (`PASSENGER`, `DRIVER`, `BOTH`, `ADMIN`). Method security via
  `@PreAuthorize` (e.g. publishing rides requires `DRIVER`/`BOTH`; all `/api/admin/**`
  requires `ADMIN` at the controller level).
- **Rate limiting** — `RateLimitFilter` applies an in-memory fixed window to sensitive
  endpoints (`/api/auth/**`, `/api/ai/**`, avatar + document uploads).
- **Auditing** — `AuditService.record(...)` writes to `audit_logs` in a
  `REQUIRES_NEW` transaction so audit rows survive outer rollbacks.
- **Notifications** — `NotificationService` records every attempt in `notifications`
  with a unique `dedup_key`; duplicate sends are silently skipped, and each row carries
  a truthful `NotificationStatus` (`SENT`, `SKIPPED_NOT_CONFIGURED`, `FAILED`).
- **Provider abstraction** — optional integrations are selected by config
  (`@ConditionalOnProperty`). With `provider=none` the app uses explainable offline
  fallbacks (haversine ETA, rule-based assistant) and never fabricates external data.
- **Concurrency** — `Ride` carries a `@Version` column (optimistic locking); conflicting
  seat updates surface as HTTP 409.

## AI / algorithms (explainable, no fabricated models)

| Capability | Approach | Where |
| --- | --- | --- |
| Route optimisation | Weighted graph + Dijkstra/A* over candidate legs | `route/algorithm/ShortestPath` |
| Hotspot detection | DBSCAN clustering of ride endpoints | `route/algorithm/Dbscan` |
| Dynamic pricing | Distance/time base + demand + route multipliers, bounded | `pricing/PricingService` |
| Driver reliability | Weighted baseline over completion/cancellation/reviews, min-sample guard | `ai/reliability/ReliabilityService` |
| Review fraud | Heuristic signals (length, duplicates, extremes, velocity) → risk score + explanation | `review/ReviewFraudDetector` |
| Assistant | Intent parsing → whitelisted tools, LLM optional | `ai/assistant/*` |
| ETA (offline) | Haversine distance ÷ configured average speed, labelled as an estimate | `tracking/TrackingService` |

The assistant **never** touches the database directly: it may only call the
`AssistantTools` methods, which are the same service APIs the REST layer uses and
enforce the caller's identity.

## Request lifecycle (example: publish a ride)

```
RideController.create
  └─ SecurityUtils.requireUserId()          # from JWT principal
  └─ RideService.create(userId, request)
       ├─ validate driver role + vehicle
       ├─ PricingService.compute(...) → suggestedPrice (+ pricing_history row)
       ├─ persist Ride (+ RideStops)
       └─ NotificationService.sendEmail(... RECORDED with dedup key)
  └─ ApiMapper.toRide(...) → RideDto
```

## Configuration profiles

| Profile | Purpose | Notes |
| --- | --- | --- |
| `dev` (default) | Local development | `ddl-auto: validate`, Flyway on, PostGIS off, providers `none` |
| `docker` | docker-compose stack | Postgres/PostGIS + Redis wired, PostGIS migration enabled |
| `prod` | Production | All secrets required, pool sizing, optional SSL, verification required |
| `test` | Automated tests | In-memory H2 (PostgreSQL mode), Flyway off, `create-drop` |
