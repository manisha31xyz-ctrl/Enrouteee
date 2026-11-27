# Agent Handover

Everything a new contributor (human or AI) needs to pick this repository up safely.

## What this project is

**Enroute** — an AI-powered intelligent carpooling and ride-reliability platform.
Spring Boot 3.4.5 / Java 21 backend (Maven) + React 18 / Vite frontend, PostgreSQL
(+ PostGIS) with Flyway, JWT auth, and optional LLM / maps / SMS / payments providers.

## Golden rules

1. **This is a continuation, not a greenfield.** Do not regenerate the frontend, do not
   duplicate entities/services/migrations, do not replace working code.
2. **Never change the frontend API contract.** Business endpoints stay at unversioned
   `/api/*` exactly as in `frontend/src/services/endpoints.js`.
3. **Never edit an applied Flyway migration.** Add a new `V<n>__*.sql`.
4. **No fabricated data.** Integrations without credentials return an explicit
   "not configured" state or an explainable offline fallback — never invented numbers.
5. **Keep entities in sync with migrations** — `ddl-auto: validate` fails fast otherwise.

## Repository map

```
Carpooling_2/
├── backend/                Spring Boot app (Maven wrapper)
│   ├── Dockerfile
│   ├── pom.xml
│   └── src/main/java/com/enroute/...   (see docs/ARCHITECTURE.md for the module map)
│       src/main/resources/db/migration/*.sql
│       src/test/java/com/enroute/*     integration tests
├── frontend/               React + Vite app
│   ├── Dockerfile, nginx.conf
├── docs/                   architecture, database, API, status, handover
├── postman/                Enroute.postman_collection.json
├── docker-compose.yml      PostGIS + Redis + backend + nginx frontend
├── .env.example            all configuration variables
├── BACKEND_INTEGRATION.md  original frontend↔backend contract
└── prompt                  the governing specification
```

## Build, run, test

```bash
# Backend — build + run all tests
cd backend && ./mvnw clean verify

# Backend — dev run (needs a local PostgreSQL; or use compose below)
cd backend && ./mvnw spring-boot:run

# Frontend
cd frontend && npm install && npm run dev      # http://localhost:5173

# Whole stack
cp .env.example .env      # set JWT_SECRET
docker compose up --build                      # http://localhost:8080
```

Success criteria for any change: `./mvnw clean verify` passes and, for UI-visible
changes, `npm run build` passes.

## Where to look first

| Topic | File |
| --- | --- |
| High-level design | [docs/ARCHITECTURE.md](ARCHITECTURE.md) |
| Schema / tables | [docs/DATABASE.md](DATABASE.md) |
| Every endpoint | [docs/API_DOCUMENTATION.md](API_DOCUMENTATION.md) |
| Feature status | [docs/IMPLEMENTATION_STATUS.md](IMPLEMENTATION_STATUS.md) |
| UI wiring | [docs/FRONTEND_BACKEND_INTEGRATION.md](FRONTEND_BACKEND_INTEGRATION.md) |
| History | [docs/DEVELOPMENT_LOG.md](DEVELOPMENT_LOG.md) |

## Configuration

All runtime configuration is environment-driven; see the root `.env.example`. Profiles:
`dev` (default), `docker`, `prod`, `test`. Optional integrations default to `none` and
degrade gracefully — see the table in [IMPLEMENTATION_STATUS.md](IMPLEMENTATION_STATUS.md).

## Testing conventions

- Integration tests extend `ApiTestSupport` (`@SpringBootTest` + `@MockMvc`,
  `@ActiveProfiles("test")`).
- Tests run on **H2 in PostgreSQL mode** with Flyway disabled. If you hit an H2-only
  SQL error that does not occur on PostgreSQL, prefer adjusting the test JDBC URL over
  changing production code.
- ADMIN accounts cannot be self-registered; tests create them directly via the repository
  (`ApiTestSupport.createAdmin`).

## Highest-value next tasks

1. Build the frontend surfaces for the backend-only capabilities (safety, live tracking,
   assistant, reliability, admin) — the APIs and contract are ready.
2. Broaden automated test coverage beyond auth/booking/women-only (admin, safety,
   tracking, assistant).
3. Replace the in-memory rate limiter with a Redis-backed one for multi-instance deploys.
4. Wire real provider credentials (SMTP, maps, SMS, payments, LLM) for production.
