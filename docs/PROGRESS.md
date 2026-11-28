# Enroute — Frontend Build Progress

React frontend for the Enroute carpooling app. Backend (Spring Boot) is written separately by the user.
All API calls are real Axios calls against `/api` with `// TODO [SPRING BOOT]` markers.

Layout: `/frontend` (React app) and `/backend` (Spring Boot project — `pom.xml`, `mvnw`, `src/main`).

## Step 0 — Audit + folder move
- [x] Audit existing files (foundation + most components/pages already present)
- [x] Move React app from repo root into `/frontend` (Java `src/` + `pom.xml` untouched)
- [x] Move Spring Boot project into `/backend` (`pom.xml`, `mvnw`, `mvnw.cmd`, `.mvn/`, `src/`)
- [x] Confirm `node_modules` present (no reinstall needed)
- [x] This PROGRESS.md checklist

## Phase 1 — Foundation
- [x] vite.config.js (`/api` proxy → http://localhost:8080)
- [x] Tailwind theme tokens (colors, fonts, shadows) from reference HTML
- [x] .env / .env.example
- [x] API layer: endpoints.js, apiClient.js (JWT + 401 refresh), types.js
- [x] Services: auth, ride, booking, user, review, support
- [x] AuthContext + useAuth
- [x] utils: formatters, tokenStorage
- [x] lookupService (cities, vehicle types)
- [x] Generic data-fetching hook (useFetch)
- [x] Routes: AppRouter, ProtectedRoute / RoleGuard / PublicOnlyRoute

## Phase 2 — Shared UI + layout
- [x] Button, Input, Select, Modal, Badge, Loader, EmptyState, ErrorState, Card
- [x] Avatar (with fallback initials)
- [x] StarRating
- [x] Form fields (Textarea, Checkbox)
- [x] Navbar, Footer, Layouts

## Phase 3 — Public pages
- [x] Home (search form)
- [x] SearchResults (filters + RideCard)
- [x] RideDetails
- [x] Login / Register
- [x] About
- [x] Contact (dedicated page)
- [x] NotFound

## Phase 4 — Authenticated pages
- [x] BookSeat (step indicator, price breakdown, notes, payment selection)
- [x] BookingConfirmation
- [x] PublishRide (multi-step — OfferRidePage)
- [x] EditRide
- [x] MyRides (upcoming/past/canceled tabs, accept/reject requests)
- [x] MyBookings (tabs, cancel, review)
- [x] Profile (personal + vehicle, edit)
- [x] ReviewModal

## Phase 5 — Finish
- [x] BACKEND_INTEGRATION.md
- [x] README.md
- [x] npm run build + lint check

## Next
- All phases complete.
