# Enroute — Scenario Test & Verification Report

**Project:** Enroute — AI-Powered Intelligent Carpooling & Ride Reliability Platform
**Scope:** Backend integration test suite + frontend production build + end-to-end feature-surface scenario sweep
**Report date:** 2026-11-28
**Environment:** Remote sandbox (Linux), non-interactive CI execution

---

## 1. Executive Summary

| Area | Result |
| --- | --- |
| Backend test suite (Maven / JUnit 5) | **22 / 22 passing** (0 failures, 0 errors) |
| End-to-end scenario sweep (A–L) | **12 / 12 passing** |
| Frontend production build (Vite) | **SUCCESS** — 1750 modules, built in 11.7 s |
| Integration defects found & fixed | **1 product bug** + 2 test-contract corrections |
| Overall verdict | **PASS — feature surface is production-viable against the current backend** |

Every feature area the frontend consumes (features A–K plus admin) was exercised against a
fully-booted application context. All assertions hold, including authentication/authorization
boundaries, DTO contracts, and the passenger/driver/admin role matrix.

---

## 2. Test Environment

- **Runtime:** Java (JDK present), Spring Boot 3.4.5, Maven 3.9.10
- **Backend test config:** H2 in PostgreSQL-compatibility mode (`application-test.yml`),
  `ddl-auto: create-drop`, Flyway disabled, Redis/mail/geocoding/payment providers disabled.
- **Test harness:** `ApiTestSupport` boots the full Spring context via
  `@SpringBootTest @AutoConfigureMockMvc @ActiveProfiles("test")`.
- **Frontend:** React 18, Vite 5.4.21, production mode (`npm run build`).
- **Network:** Maven dependency resolution performed through the sandbox egress proxy.

---

## 3. Backend Test Suite — Detailed Results

Command: `mvn test` (from `/workspace/backend`)

| Test class | Tests | Failures | Errors | Time |
| --- | --- | --- | --- | --- |
| `AuthFlowIntegrationTest` | 6 | 0 | 0 | 0.64 s |
| `RideBookingIntegrationTest` | 3 | 0 | 0 | 0.76 s |
| `WomenOnlyMatchingIntegrationTest` | 1 | 0 | 0 | 0.45 s |
| `ScenarioCoverageIntegrationTest` (new) | 12 | 0 | 0 | 23.0 s |
| **Total** | **22** | **0** | **0** | — |

### 3.1 Pre-existing coverage

**`AuthFlowIntegrationTest` (6)**
- `registerIssuesTokensAndProfile` — registration issues access + refresh tokens and returns a profile.
- `loginReturnsFreshTokens` — login returns a fresh token pair.
- `loginRejectsWrongPassword` — invalid credentials rejected.
- `meRequiresAuthentication` — `/api/auth/me` requires a token.
- `meReturnsAuthenticatedProfile` — authenticated profile returned.
- `adminRoleCannotBeSelfAssigned` — self-registration as ADMIN is forbidden (403).

**`RideBookingIntegrationTest` (3)**
- `passengerCanBookAndSeatIntegrityIsEnforced` — seat count is enforced atomically.
- `driverCannotBookOwnRide` — a driver cannot book their own published ride.
- `anonymousCannotPublishRide` — publishing a ride requires authentication.

**`WomenOnlyMatchingIntegrationTest` (1)**
- `womenOnlyRideIsHiddenFromMaleViewersAndCannotBeBooked` — women-only rides are hidden from
  male viewers and cannot be booked by them.

### 3.2 New scenario sweep — `ScenarioCoverageIntegrationTest` (12)

End-to-end tests covering the exact feature surface the frontend consumes. Each test registers
real users (PASSENGER / DRIVER / admin), performs real HTTP calls through MockMvc, and asserts
both **happy paths** and **authorization boundaries**.

| # | Scenario | Coverage highlights |
| --- | --- | --- |
| A | **Auth refresh & logout** | login → refresh token rotation (`$.token` issued) → logout 2xx |
| B | **Ride search filters** | `from`/`to`/`instantBook`/`maxPrice`/`sort`/`page`/`size`; asserts paged `$.content[]` |
| C | **Booking request → accept** | PENDING → CONFIRMED; passenger "my bookings"; passenger cannot self-accept (4xx) |
| D | **Route engine** | anon `/common` → 401; `/plan` (origin/destination/dataQuality); `/common`, `/hotspots`; feedback round-trip |
| E | **Pricing** | anon `/estimate` → 401; authenticated estimate (finalPrice/currency/explanation); per-ride suggestion |
| F | **Reviews + fraud visibility** | passenger→driver review (rating, visibility); self-review → 400; public listing |
| G | **Reliability** | `/ai/reliability/me` score+category; lookup anon → 401, authenticated → 200 |
| H | **Safety** | contacts CRUD, SOS, report, own events; non-admin `/events/all` → 403; delete contact |
| I | **Driver verification** | licence PUT, multipart document upload, submit-for-review, history |
| J | **Tracking** | start → publish location → read state → share token → public view; outsider → 4xx |
| K | **AI assistant** | `/chat` returns reply + conversationId; `/conversations` list |
| L | **Admin surface** | analytics/users/reviews/compensations for admin; passenger → 403 |

---

## 4. Scenario Matrix — Auth & Role Boundary Verification

The sweep explicitly proves the security model is enforced end-to-end:

| Call | Anonymous | Passenger | Driver | Admin | Asserted in |
| --- | --- | --- | --- | --- | --- |
| `POST /api/pricing/estimate` | 401 | 200 | 200 | 200 | E |
| `GET /api/routes/common` | 401 | 200 | 200 | 200 | D |
| `GET /api/ai/reliability/{id}` | 401 | 200 | 200 | 200 | G |
| `POST /api/rides` | 401 | 200 | 200 | 200 | B, D |
| `PATCH /api/bookings/{id}/accept` | 401 | **4xx** | 200 | — | C |
| `GET /api/safety/events/all` | 401 | **403** | **403** | 200 | H |
| `GET /api/admin/analytics` | 401 | **403** | **403** | 200 | L |
| `GET /api/admin/users` | 401 | **403** | **403** | 200 | L |
| `POST /api/reviews` (self) | 401 | **400** | — | — | F |
| `GET /api/tracking/rides/{id}` (outsider) | 401 | **4xx** | — | — | J |
| `GET /api/tracking/share/{token}` | **200** | 200 | 200 | 200 | J |

Key confirmations:
- `/api/pricing/**`, `/api/routes/**`, `/api/ai/**` **require authentication** (anonymous → 401).
- Admin-only endpoints return **403** (not 401) for authenticated non-admins — correct distinction.
- Public read-only surface (`/api/tracking/share/{token}`) is genuinely reachable unauthenticated.

---

## 5. DTO Contract Verification

All frontend-consumed response shapes were validated against live responses:

- **Pricing** — `PriceEstimateDto` = `basePrice`, `demandAdjust`, `routeAdjust`, `finalPrice`,
  `currency`, `explanation`, `dataQuality`. Confirmed via scenario E.
- **Route plan** — `RoutePlanResponse` top-level = `origin`, `destination`, `recommended`,
  `alternatives`, `dataQuality`, `explanation`, `generatedAt` (no top-level `algorithm`).
- **Reviews** — public `ReviewDto` exposes only `visibility` (never raw moderation internals).
- **Reliability** — `ReliabilityDto` = `score`, `category`, `factors[]`, `explanation`, `method`.
- **Women-only** — accepted as a **top-level** create field, surfaced **nested in `preferences`**
  in responses; enforced by matching + booking rules.
- **Rides** — paginated `{ content: [...] }` envelope for search.

---

## 6. Integration Defect Found & Fixed

### 6.1 Product bug — `/routes` page required auth but was routed public

**Symptom:** `SmartRoutesPage` (`/routes`) was registered in the public route group, but every
`/api/routes/**` endpoint requires authentication. Anonymous visitors landing on `/routes` would
receive 401s and fall through to the error/empty state.

**Fix:** Moved the `/routes` route out of the public `MainLayout` group and into the protected
route group immediately after `/offer` in [AppRouter.jsx](file:///workspace/frontend/src/routes/AppRouter.jsx).

**Verification:** Backend scenario D asserts `GET /api/routes/common` returns 401 for anonymous
callers, confirming auth is mandatory; the frontend now only exposes the page behind the auth guard.

### 6.2 Test-contract corrections (not product defects)

These were incorrect assumptions in the *new* scenario test, corrected after inspecting the
backend — they confirm the backend behaves correctly:

- **Pricing suggestion needs geometry.** `PricingService.suggestForRide` throws
  `400 Bad Request` when a ride has neither a distance nor origin/destination coordinates.
  Corrected the test to publish rides with `originLat/Lng` + `destLat/Lng` so a distance is
  derived (`ESTIMATED_FROM_COORDINATES`).
- **Route feedback is participant-only.** `RouteService.submitFeedback` rejects (403) users who
  did not take part in the ride. Corrected the test so the passenger books a seat before leaving
  feedback — this is intended anti-abuse behaviour.

---

## 7. Frontend Production Build

Command: `npm run build` (from `/workspace/frontend`) — **SUCCESS**

| Artifact | Size | Gzip |
| --- | --- | --- |
| `index.html` | 1.17 kB | 0.62 kB |
| `assets/index-*.css` | 42.33 kB | 7.76 kB |
| `assets/index-*.js` | 761.35 kB | 207.72 kB |
| `assets/logo-*.png` | 264.10 kB | — |

- 1750 modules transformed, built in 11.73 s.
- **Advisory:** single JS chunk exceeds 500 kB → consider route-level `React.lazy()` +
  `manualChunks` code-splitting. This is a performance note, not a build failure.

### 7.1 Frontend structure (current)

| Layer | Count |
| --- | --- |
| Pages | 37 |
| Services | 19 |
| Components | 28 |
| Hooks | 2 |

All API access flows through the centralized service layer (`src/services/*`) with a single
`endpoints.js` map, verified 1:1 against backend controller mappings.

---

## 8. How to Reproduce

```bash
# Backend — full suite (22 tests)
cd /workspace/backend && mvn test

# Backend — scenario sweep only (12 tests)
cd /workspace/backend && mvn -Dtest=ScenarioCoverageIntegrationTest test

# Frontend — production build
cd /workspace/frontend && npm run build
```

Surefire reports: `/workspace/backend/target/surefire-reports/`.

---

## 9. Conclusion

The backend feature surface consumed by the Enroute frontend is **fully functional and correctly
secured** across all tested scenarios. The scenario sweep passes 12/12, the regression suite passes
22/22, and the frontend compiles cleanly for production. One genuine integration bug (public
`/routes` page hitting auth-only APIs) was found and fixed. The two remaining scenario adjustments
were test-side contract corrections that confirm — rather than contradict — backend behaviour.

**Recommended follow-ups (non-blocking):**
1. Add route-level code-splitting to reduce the 761 kB JS bundle.
2. Optional: promote `ScenarioCoverageIntegrationTest` into the permanent CI suite as end-to-end
   regression coverage for features A–L.
