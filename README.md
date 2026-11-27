# Enroute — AI-Powered Intelligent Carpooling & Ride Reliability Platform

Enroute matches drivers with spare seats to passengers heading the same way, and layers
on route optimisation, explainable dynamic pricing, driver reliability scoring, a
conversational assistant, live GPS tracking, safety tooling and a full admin console.

- **Backend:** Spring Boot 3.4.5 · Java 21 · Maven · Spring Security (JWT) · JPA/Hibernate
- **Frontend:** React 18 · Vite · Tailwind CSS · Axios
- **Data:** PostgreSQL 16 (+ PostGIS optional) with Flyway migrations
- **Optional integrations:** LLM, maps/routing, SMS, payments, Redis — all provider-gated
  and defaulting to explainable offline behaviour

## Quick start (Docker — everything)

```bash
cp .env.example .env           # then set a strong JWT_SECRET
docker compose up --build
```

Then open:

| URL | What |
| --- | --- |
| http://localhost:8080 | The web app (nginx serving the built frontend, proxying `/api` + `/ws`) |
| http://localhost:8080/swagger-ui.html | Interactive API explorer |
| http://localhost:8080/api/docs | OpenAPI JSON |
| http://localhost:8080/actuator/health | Health probe |

The compose stack runs PostgreSQL + PostGIS, Redis, the backend and the frontend.

## Quick start (local development)

Prerequisites: JDK 21, Node 20+, a PostgreSQL 16 instance.

```bash
# Backend
cd backend
export DATABASE_URL=jdbc:postgresql://localhost:5432/enroute
export DATABASE_USERNAME=enroute DATABASE_PASSWORD=enroute
export JWT_SECRET=change-me-to-a-long-random-secret
./mvnw spring-boot:run                    # http://localhost:8080

# Frontend (separate terminal)
cd frontend
npm install
npm run dev                               # http://localhost:5173 (proxies /api to :8080)
```

## Tests & build verification

```bash
cd backend  && ./mvnw clean verify        # compiles + runs integration tests (H2)
cd frontend && npm run build              # production bundle into frontend/dist
```

The backend test suite runs against in-memory H2 in PostgreSQL-compatibility mode; no
external database is required for `verify`.

## Configuration

Every setting is environment-driven — see [`.env.example`](.env.example) for the full
list. Key variables:

| Variable | Purpose |
| --- | --- |
| `SPRING_PROFILES_ACTIVE` | `dev` (default), `docker`, `prod` |
| `DATABASE_URL` / `DATABASE_USERNAME` / `DATABASE_PASSWORD` | PostgreSQL connection |
| `JWT_SECRET` | **Required in prod** — long random value (≥ 32 bytes) |
| `CORS_ALLOWED_ORIGINS` | Origins allowed to call the API |
| `PUBLIC_BASE_URL` | Base URL used in emails/links |
| `POSTGIS_ENABLED` | Enable the spatial migration + queries |
| `MAPS_PROVIDER` / `LLM_PROVIDER` / `SMS_PROVIDER` / `PAYMENT_PROVIDER` | Optional providers (`none` = offline fallback) |
| `SMTP_*` | Outbound email; leave host empty to log instead of send |
| `ENROUTE_ADMIN_EMAIL` / `ENROUTE_ADMIN_PASSWORD` | Optional bootstrap admin |

Secrets must never be committed — `.env` is git-ignored; only `.env.example` is tracked.

## Project structure

```
├── backend/          Spring Boot app (see backend/src/main/java/com/enroute)
├── frontend/         React + Vite app
├── docs/             Architecture, database, API, status, handover
├── postman/          Postman collection for the whole API
├── docker-compose.yml
└── .github/workflows/ci.yml
```

## Documentation

| Document | Contents |
| --- | --- |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Design, module map, algorithms, profiles |
| [docs/DATABASE.md](docs/DATABASE.md) | Tables, enums, migrations, test DB |
| [docs/API_DOCUMENTATION.md](docs/API_DOCUMENTATION.md) | Every endpoint with auth requirements |
| [docs/FRONTEND_BACKEND_INTEGRATION.md](docs/FRONTEND_BACKEND_INTEGRATION.md) | How the UI talks to the API |
| [docs/IMPLEMENTATION_STATUS.md](docs/IMPLEMENTATION_STATUS.md) | Feature-by-feature status |
| [docs/DEVELOPMENT_LOG.md](docs/DEVELOPMENT_LOG.md) | Chronological work log |
| [docs/AGENT_HANDOVER.md](docs/AGENT_HANDOVER.md) | Onboarding for the next contributor |

## API overview

Business endpoints live under `/api` (unversioned, matching the frontend contract):

`/api/auth` · `/api/users` · `/api/rides` · `/api/bookings` · `/api/reviews` ·
`/api/routes` · `/api/pricing` · `/api/drivers` · `/api/safety` · `/api/tracking` ·
`/api/ai` · `/api/contact` · `/api/admin`

See [docs/API_DOCUMENTATION.md](docs/API_DOCUMENTATION.md) or Swagger UI for details, and
import [`postman/Enroute.postman_collection.json`](postman/Enroute.postman_collection.json)
to exercise them.

## Security notes

- Access tokens are short-lived; refresh tokens are opaque, stored as SHA-256 hashes and
  rotated on every use.
- Sensitive endpoints (`/api/auth/**`, `/api/ai/**`, uploads) are rate-limited.
- All `/api/admin/**` routes require the `ADMIN` role (`@PreAuthorize` at the controller level).
- Notifications and audit entries record truthful status; nothing is silently faked.
