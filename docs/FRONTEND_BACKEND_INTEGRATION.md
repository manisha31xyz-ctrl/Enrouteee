# Frontend ↔ Backend Integration

This document describes how the React frontend talks to the Spring Boot backend and
which parts of the API the current UI consumes.

## Wiring

| Environment | Frontend origin | How `/api` is reached |
| --- | --- | --- |
| Local dev | `http://localhost:5173` (Vite) | Vite dev proxy `'/api' → http://localhost:8080` (`frontend/vite.config.js`) |
| Docker / prod | `http://localhost:8080` (nginx) | nginx `location /api/` → `http://backend:8080` (`frontend/nginx.conf`) |

- `frontend/.env.example` → `VITE_API_BASE_URL` (default `/api` when served by nginx;
  `http://localhost:8080/api` for a dev server hitting a remote API).
- **CORS** is only needed when the API is called from a different origin than the one
  serving it. Configure `CORS_ALLOWED_ORIGINS` (backend `enroute.cors.allowed-origins`),
  default `http://localhost:5173,http://127.0.0.1:5173`.

## Authentication flow (already implemented in `frontend/src/services/apiClient.js`)

1. `POST /api/auth/register` or `POST /api/auth/login` → `{ token, refreshToken, tokenType, user }`.
2. The access `token` is attached as `Authorization: Bearer <token>` on every request.
3. On `401`, the client calls `POST /api/auth/refresh` with the stored `refreshToken`
   and retries once with the new `token`. Refresh tokens are **rotated** server-side,
   so the client must persist the newly returned `refreshToken`.
4. `POST /api/auth/logout` revokes all of the caller's refresh tokens.

## Endpoint contract used by the current UI

Source of truth: `frontend/src/services/endpoints.js` + `BACKEND_INTEGRATION.md`.
All of these are implemented.

| Frontend call | Endpoint | Notes |
| --- | --- | --- |
| register / login / logout / refresh | `/api/auth/*` | see above |
| `getMe` / `updateMe` / `uploadAvatar` / `upsertVehicle` | `/api/users/me*` | avatar + documents are `multipart/form-data` |
| `searchRides` / `getRideById` / `createRide` / `updateRide` / `deleteRide` / `getMyRides` / `getPopularRoutes` | `/api/rides*` | search is paged (`Page<RideDto>`) |
| `getCities` / `getVehicleTypes` | `/api/rides/cities`, `/api/rides/vehicle-types` | public lookups |
| `createBooking` / `getMyBookings` / `getBookingById` / `cancelBooking` / `acceptBooking` / `rejectBooking` | `/api/bookings*` | |
| `createReview` / `getReviewsByUser` | `/api/reviews*` | |
| contact form | `POST /api/contact` | public |

> Search responses are serialised as a Spring `Page`, i.e. `{ content: [...], totalElements, number, size, ... }`.

## Backend capabilities beyond the current UI

These endpoints exist and are covered by tests, but have **no UI** yet. They are
additive and do not change the frontend contract:

- **Safety** — `/api/safety/contacts`, `/api/safety/sos`, `/api/safety/report`, `/api/safety/events`
- **Live tracking** — `/api/tracking/*` + WebSocket `/ws` (topic `/topic/ride/{rideId}`)
- **AI assistant** — `/api/ai/assistant/*`
- **Driver reliability** — `/api/ai/reliability/*`
- **Route planning** — `/api/routes/*` (plan, common, hotspots, feedback)
- **Pricing** — `/api/pricing/*`
- **Driver verification** — `/api/drivers/*`
- **Admin** — `/api/admin/*` (see [API_DOCUMENTATION.md](API_DOCUMENTATION.md))

To surface any of these in the UI, add the path to `endpoints.js`, a thin service
function, and a page/component — the backend contract is already stable.

## Reducing `// TODO [SPRING BOOT]` markers

Each row in `BACKEND_INTEGRATION.md` corresponds to a TODO marker in the frontend
services. The backend implements every one of those rows, so the markers can be removed
as the corresponding UI flows are verified against a running backend.

## Local end-to-end checklist

```bash
# 1. Database + stack
cp .env.example .env      # set JWT_SECRET
docker compose up --build # backend :8080 (via nginx), Postgres, Redis

# 2. Or run pieces directly
cd backend  && ./mvnw spring-boot:run          # needs a local Postgres
cd frontend && npm install && npm run dev      # http://localhost:5173

# 3. Verify
curl http://localhost:8080/actuator/health
open  http://localhost:8080/swagger-ui.html
```
