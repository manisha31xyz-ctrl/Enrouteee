# Enroute — Run Commands Reference

All commands to build, run, and test the Enroute project.

**Structure:** `backend/` (Spring Boot), `frontend/` (React + Vite), root `docker-compose.yml`.

## Prerequisites

- JDK 21
- Node 20+
- Docker + Docker Compose (for the container route)
- PostgreSQL 16 (only for the manual local backend route; tests don't need it)

---

## Option 1 — Run everything with Docker (recommended)

```bash
cd /workspace
cp .env.example .env                 # then set a strong JWT_SECRET in .env
docker compose up --build            # builds + starts postgres, redis, backend, frontend
```

Then open:

| URL | What |
| --- | --- |
| http://localhost:8080 | The web app (nginx serving the built frontend, proxying `/api` + `/ws`) |
| http://localhost:8080/swagger-ui.html | Interactive API explorer |
| http://localhost:8080/api/docs | OpenAPI JSON |
| http://localhost:8080/actuator/health | Health probe |

Lifecycle commands:

```bash
docker compose up -d                 # start detached
docker compose logs -f backend       # tail backend logs
docker compose ps                    # status
docker compose down                  # stop + remove containers
docker compose down -v               # also wipe volumes (DB / Redis / uploads)
docker compose up --build backend    # rebuild just the backend
```

---

## Option 2 — Local development (backend + frontend separately)

Prereq: a running PostgreSQL 16 with a database `enroute`.

Backend (terminal 1):

```bash
cd /workspace/backend
export DATABASE_URL=jdbc:postgresql://localhost:5432/enroute
export DATABASE_USERNAME=enroute
export DATABASE_PASSWORD=enroute
export JWT_SECRET=change-me-to-a-long-random-secret
./mvnw spring-boot:run               # serves http://localhost:8080
```

Frontend (terminal 2):

```bash
cd /workspace/frontend
cp .env.example .env                 # optional; defaults to http://localhost:8080/api
npm install
npm run dev                          # serves http://localhost:5173, proxies /api + /ws -> :8080
```

Frontend scripts:

```bash
npm run dev                          # dev server (hot reload)
npm run build                        # production bundle -> frontend/dist
npm run preview                      # serve the built bundle locally
```

---

## Option 3 — Tests & build verification

```bash
# Backend: compile + run the full integration suite (H2, no external DB needed)
cd /workspace/backend && ./mvnw clean verify

# Backend: tests only
cd /workspace/backend && ./mvnw test

# Backend: scenario sweep only (features A-L)
cd /workspace/backend && ./mvnw -Dtest=ScenarioCoverageIntegrationTest test

# Frontend: production build
cd /workspace/frontend && npm run build

# Full stack via Docker (optional smoke test)
cd /workspace && docker compose up --build
```

Surefire reports land in `/workspace/backend/target/surefire-reports/`.

---

## Optional — enable real providers (instead of offline fallbacks)

All optional; each defaults to `none` (= explainable offline behaviour). Edit `.env` before `docker compose up`:

```bash
LLM_PROVIDER=openai  LLM_API_KEY=sk-...                        # AI assistant
MAPS_PROVIDER=osrm   OSRM_BASE_URL=https://router.project-osrm.org
SMS_PROVIDER=webhook SMS_BASE_URL=... SMS_API_KEY=...
PAYMENT_PROVIDER=none
SMTP_HOST=smtp.example.com  SMTP_USERNAME=...  SMTP_PASSWORD=...   # empty host -> logs instead
REDIS_ENABLED=true   POSTGIS_ENABLED=true
ENROUTE_ADMIN_EMAIL=admin@example.com  ENROUTE_ADMIN_PASSWORD=...  # bootstrap an ADMIN on startup
```

---

## Notes

- `JWT_SECRET` must be set for the `docker` profile (compose fails fast without it); use >= 32 random bytes for prod.
- Local dev needs a real Postgres; the test suite does **not** (it uses in-memory H2 in PostgreSQL-compatibility mode).
- The Vite dev server proxies `/api` and `/ws` to `http://localhost:8080`, so the backend must be running for the frontend to work.
- Full env reference: [`.env.example`](../.env.example) and [`frontend/.env.example`](../frontend/.env.example).
