# Enroute — Carpooling Frontend

React (Vite) + Tailwind CSS frontend for the Enroute carpooling app.
Backend only: this repository also contains a Spring Boot project (`pom.xml`, `src/main/java`) that is **not** touched by the frontend.

> Frontend-only. No backend code, no mock services, no sample data — every data section renders from API state and handles loading, empty, and error cases.

## Requirements

- Node.js 18+
- The Spring Boot backend running locally on `http://localhost:8080` (for real data)

## Setup

```bash
cd frontend
npm install
cp .env.example .env
npm run dev        # http://localhost:5173
```

Other scripts:

```bash
npm run build      # production build into frontend/dist
npm run preview    # preview the production build
```

## Environment variables

| Variable | Default | Description |
|---|---|---|
| `VITE_API_BASE_URL` | `/api` | API base URL. In dev, `/api` is proxied to `http://localhost:8080`. |
| `VITE_APP_NAME` | `Enroute` | App name shown in the UI. |

## Project structure

```
frontend/
  index.html
  vite.config.js          # /api → http://localhost:8080 proxy
  tailwind.config.js      # Enroute theme tokens (colors, fonts, shadows)
  src/
    assets/images/        # logo.png, app-icon.png (project assets only)
    components/
      common/             # Button, Input, CityInput, Select, Textarea, Checkbox,
                          # Modal, Badge, Loader, EmptyState, ErrorState, Card,
                          # Avatar, StarRating, ReviewModal
      layout/             # Navbar, Footer, Layouts (Main/Account/Auth)
      rides/              # RideCard
      bookings/           # BookingCard, MyRideCard
    context/AuthContext.jsx
    hooks/                # useAuth, useFetch
    pages/                # Home, Search, RideDetails, Login, Register, About,
                          # Contact, NotFound, OfferRide (PublishRide), EditRide,
                          # BookSeat, BookingConfirmation, account/*
    routes/               # AppRouter, ProtectedRoute (+ RoleGuard, PublicOnlyRoute)
    services/             # apiClient, endpoints, types, auth/ride/booking/user/
                          # review/lookup/support services
    styles/index.css
    utils/                # formatters, tokenStorage
```

## Routes

| Path | Page | Access |
|---|---|---|
| `/` | Home (search form) | public |
| `/search` | Search results + filters | public |
| `/rides/:id` | Ride details | public |
| `/about`, `/contact` | About, Contact | public |
| `/login`, `/register` | Auth | public (redirects if signed in) |
| `/offer` | Publish a ride (multi-step) | signed in |
| `/rides/:id/edit` | Edit ride | signed in (owner) |
| `/rides/:id/book` | Book a seat (checkout) | signed in |
| `/bookings/:id/confirmation` | Booking confirmation / ticket | signed in |
| `/account/profile`, `/account/my-rides`, `/account/my-bookings` | Account | signed in |

## Backend integration

All HTTP calls live in `src/services/*` and use a shared Axios client with a JWT request interceptor and a 401 refresh flow.
Every backend dependency is marked in code as:

```
// TODO [SPRING BOOT]: <what is needed> | <HTTP method> <endpoint> | request: <fields> | response: <fields>
```

The full endpoint contract (file, function, endpoint, method, request/response, auth) is in [BACKEND_INTEGRATION.md](../BACKEND_INTEGRATION.md).

## Build status

- `npm run build` completes successfully.
- Progress checklist: [PROGRESS.md](../PROGRESS.md).
