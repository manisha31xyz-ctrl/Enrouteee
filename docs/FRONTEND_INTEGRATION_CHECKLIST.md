# Enroute — Frontend ↔ Backend Integration Checklist

This document is both **the feature integration checklist** (requested deliverable) and the
**frontend conventions brief** used while extending the existing Enroute UI. It maps every
newly-implemented backend capability to its frontend surface and the exact API contract.

Legend: `[x]` integrated · `[ ]` pending · `DEP` external dependency / not provided by backend.

---

## 1. Conventions brief (shared contract)

**Stack:** React 18 · Vite 5 · Tailwind CSS 3 · react-router-dom v6 · react-hook-form + zod
(`@hookform/resolvers/zod`) · react-hot-toast · lucide-react · Material Symbols Outlined font ·
`@stomp/stompjs` + `sockjs-client` (live tracking).

**Design tokens (Tailwind):** `primary` (`#022217`, text `on-primary`), `secondary-container`
(`#cef070`, text `on-secondary-fixed`), `brand-pill`, `background`, `surface`,
`surface-container-low / -lowest / (base) / -high`, `on-surface`, `on-surface-variant`,
`outline`, `outline-variant`, `error` / `error-container` / `on-error-container`,
`tertiary-fixed` / `on-tertiary-fixed`, `brand-border`. Headings use `font-editorial`
(Newsreader). Cards `rounded-2xl`/`rounded-3xl`; pills `rounded-full`.

**Material icon:** `<span className="material-symbols-outlined">directions_car</span>`

### common components
| import | props |
|---|---|
| `components/common/Button` | `variant: primary\|lime\|secondary\|outline\|danger\|ghost`, `size: sm\|md\|lg`, `loading`, `type` |
| `components/common/Card` | `padding` (default `p-6`), `className` |
| `components/common/Badge` | `variant: lime\|forest\|success\|warning\|error\|neutral` |
| `components/common/Input` | forwardRef · `label, error, hint, icon, datalist` |
| `components/common/Select` | `label, error, options: (string\|{value,label})[], placeholder` |
| `components/common/Textarea` | forwardRef · `label, error, hint, rows` |
| `components/common/Checkbox` | `label, hint, error, variant: switch\|checkbox` |
| `components/common/Modal` | `isOpen, onClose, title, subtitle, maxWidth` |
| `components/common/ConfirmDialog` | `isOpen, onClose, onConfirm, title, message, confirmLabel, cancelLabel, variant: primary\|danger, loading` |
| `components/common/Tabs` | `tabs: {id,label,icon,count}[], value, onChange` |
| `components/common/StatCard` | `label, value, icon, hint, tone: default\|lime\|warning\|error\|success` |
| `components/common/ProgressBar` | `value, max, tone: primary\|lime\|success\|warning\|error, label, showValue` |
| `components/common/Skeleton` | `Skeleton`, `SkeletonCard`, `SkeletonList` |
| `components/common/Pagination` | `page` (0-based), `totalPages`, `totalElements`, `onPageChange` |
| `components/common/PageHeader` | `title, eyebrow, description, icon, actions` |
| `components/common/EmptyState` | `icon, title, description, actionLabel, onAction, secondaryAction` |
| `components/common/ErrorState` | `title, message, onRetry` |
| `components/common/Loader` | `label, fullPage` |
| `components/common/StarRating` | `value, onChange?, size, showValue` |
| `components/common/Avatar` | `src, name, size: sm\|md\|lg\|xl, shape: circle\|square` |
| `components/common/CityInput` | forwardRef · city autocomplete `Input` |

### utils
- `utils/formatters` → `formatCurrency(amount, currency='USD')`, `formatDate(iso)`, `formatTime(iso)`, `formatDuration(minutes)`, `extractApiError(error, fallback)`
- `utils/enums` → `humanize(v)`, `statusMeta(kind, v) -> {label, variant}` where `kind ∈` `rideStatus|bookingStatus|verificationStatus|moderationStatus|fraudLabel|reliabilityCategory|compensationStatus|notificationStatus|paymentStatus|reviewVisibility`; `roleLabel(v)`; `LUGGAGE_OPTIONS`; `ROLE_OPTIONS`
- `utils/tokenStorage` → session token helpers

### hooks
- `useFetch(fetcher, deps, {immediate}) -> {data, loading, error, isEmpty, refetch, setData}`
- `useAuth() -> {user, token, loading, isAuthenticated, isAdmin, login, register, logout, refreshProfile, setUser, hasRole(allowedRoles)}` — UX-only; backend enforces authz.

### services (all thin wrappers over `apiClient`)
- `authService`: register, login, logout, verifyEmail(token), resendVerification(email), forgotPassword({email}), resetPassword({token,newPassword})
- `userService`: getMe, updateMe, uploadAvatar, upsertVehicle
- `rideService`: searchRides(params), getRideById, createRide, updateRide, deleteRide, getMyRides, getPopularRoutes
- `bookingService`: createBooking, getMyBookings, getBookingById, cancelBooking, acceptBooking, rejectBooking
- `reviewService`: createReview, getUserReviews
- `routeService`: plan, getCommonRoutes(limit), getHotspots(limit), submitFeedback, getRideFeedback(rideId)
- `pricingService`: estimate(payload), suggestForRide(rideId)
- `driverService`: getMyProfile, updateMyProfile, getMyDocuments, uploadDocument(file,docType), submitForReview, getMyHistory
- `safetyService`: getContacts, addContact, updateContact, deleteContact, triggerSos, reportIncident, getMyEvents
- `trackingService`: postLocation, getTracking, startRide, completeRide, createShareLink, revokeShareLink, getSharedView
- `assistantService`: chat({message,conversationId}), getConversations, getConversation(id), deleteConversation(id)
- `reliabilityService`: getMyReliability, getDriverReliability(driverId)
- `adminService`: getAnalytics, getSystemStatus, getUsers, getUser, updateUser, getVerifications, decideVerification, suspendDriver, getVehicles, setVehicleVerified, getRides, cancelRide, getBookings, getDisputes, resolveDispute, getCompensations, updateCompensationStatus, getReviews, getFlaggedReviews, moderateReview, getSafetyEvents, getPricingConfig, getAuditLogs
- `services/realtime/trackingSocket` → `TrackingSocket(rideId, {onMessage,onConnect,onError,onDisconnect})`, `.activate()`, `.publishLocation(lat,lng)`, `.deactivate()`

### backend enums (values)
- UserRole: PASSENGER, DRIVER, BOTH, ADMIN
- RideStatus: SCHEDULED, IN_PROGRESS, COMPLETED, CANCELLED
- BookingStatus: PENDING, CONFIRMED, REJECTED, CANCELLED, COMPLETED
- VerificationStatus: PENDING, APPROVED, REJECTED, SUSPENDED
- LuggageSize: SMALL, MEDIUM, LARGE
- ReviewVisibility: PUBLIC, HIDDEN_PENDING, HIDDEN
- FraudLabel: GENUINE_LIKELY, SUSPICIOUS, POTENTIALLY_FRAUDULENT
- ReliabilityCategory: INSUFFICIENT_HISTORY, LOW, MEDIUM, HIGH
- ModerationStatus: PENDING, APPROVED, REJECTED
- PaymentStatus: NOT_COLLECTED, RECORDED, FAILED
- CompensationStatus: RECORDED_NOT_TRANSFERRED, WAIVED, REVIEW
- NotificationStatus: SENT, SKIPPED_NOT_CONFIGURED, FAILED

---

## 2. Feature integration checklist

### A. Authentication & user management
- [x] Register / login (existing) · `POST /auth/register|login`
- [x] JWT access + rotating refresh via `apiClient` interceptor · `POST /auth/refresh`
- [x] Logout · `POST /auth/logout`
- [x] Email verification · `POST /auth/verify-email` → page `/verify-email`
- [x] Resend verification · `POST /auth/resend-verification`
- [x] Forgot / reset password · `POST /auth/forgot-password|reset-password` → `/forgot-password`, `/reset-password`
- [x] Profile view/edit, avatar, vehicle · `/users/me*`
- [x] User preferences (gender + ride prefs)
- [x] Role-based interfaces (`hasRole` matrix; ADMIN isolated)
- [x] Session-expiry handling (`enroute:unauthorized` event → logout)

### B. Ride publishing & discovery
- [x] Publish / edit / cancel ride · `POST|PUT|DELETE /rides*`
- [x] Search with filters + sort + pagination · `GET /rides`
- [x] Ride details, pickup/dropoff, seats · `GET /rides/{id}`
- [x] Popular routes · `GET /rides/popular`
- [x] womenOnly / luggage / coords captured on publish
- [x] Route feedback on a ride · `POST /routes/feedback`

### C. Intelligent route recommendation
- [x] Route plan + alternatives · `POST /routes/plan` → `/routes`
- [x] Common routes · `GET /routes/common`
- [x] Hotspots (DBSCAN) · `GET /routes/hotspots`
- [x] AI recommendations visually distinguished from plain results

### D. Dynamic ride pricing
- [x] Fare estimate from route inputs · `POST /pricing/estimate`
- [x] Suggested fare for a ride · `GET /pricing/rides/{rideId}`
- [x] Price breakdown + demand/route adjustments + explanation (backend-only values)

### E. Booking & management
- [x] Request / accept / reject / cancel · `POST|PATCH /bookings*`
- [x] Booking history + status · `GET /bookings/my`
- [x] Passenger management on My Rides

### F. Ride reliability & compensation
- [x] Driver reliability score + factors · `GET /ai/reliability/me`, `/ai/reliability/{driverId}`
- [x] Compensation status surfaced (records; amounts computed by backend)
- [ ] Cancellation policy text is backend-provided via CancellationDto; no public list endpoint → shown where a record exists.

### G. Reviews & ratings
- [x] Submit review (post-ride) · `POST /reviews`
- [x] Public reviews for a user · `GET /reviews/user/{userId}`
- [x] Verified vs pending moderation visibility (`ReviewVisibility`)
- [ ] DEP: "Report an inappropriate review" — no backend endpoint exists; UI notes the dependency instead of faking it.

### H. Fraudulent review detection
- [x] Moderation status / fraud label shown to **admins only** (admin review queue)
- [x] `RiskScore`/`fraudLabel` never exposed to ordinary users (only `ReviewVisibility` public status)

### I. Women's safety
- [x] Verified-user indicators (`emailVerified/phoneVerified/idVerified`, driver `trusted`)
- [x] Women-only ride preference (`womenOnly`) publish + filter + badge
- [x] Emergency contacts CRUD · `/safety/contacts*`
- [x] SOS · `POST /safety/sos`
- [x] Incident reports · `POST /safety/report`
- [x] Safety events · `GET /safety/events`
- [x] Live-sharing / trusted driver info on tracking

### J. AI conversational travel assistant
- [x] Chat · `POST /ai/assistant/chat` → `/assistant` + floating widget
- [x] Conversation history · `GET /ai/assistant/conversations`, `/conversations/{id}`
- [x] Suggested questions, typing indicator, missing-field prompts, `requiresConfirmation` separated from confirmed actions

### K. Notifications
- [ ] DEP: **No REST endpoint to list notifications** (backend `NotificationService` is internal /
      fire-and-forget; statuses SENT / SKIPPED_NOT_CONFIGURED / FAILED are recorded server-side only).
      The UI does not fake a list; it documents the dependency and surfaces real-time ride/anomaly
      signals where the WebSocket provides them.

### Dashboards
- [x] Passenger dashboard · `/account`
- [x] Driver dashboard (rides, requests, reliability, earnings summary) · `/account` (role-aware) + `/account/driver`
- [x] Admin console · `/admin` (guard: `isAdmin` + backend `@PreAuthorize`)

---

## 3. Route map

| path | layout | guard |
|---|---|---|
| `/` `/search` `/rides/:id` `/about` `/contact` `/routes` | Main | public |
| `/login` `/register` `/forgot-password` `/reset-password` `/verify-email` | Auth | public-only |
| `/assistant` | Main | protected |
| `/rides/:id/book` `/rides/:id/edit` `/rides/:id/track` | Main | protected |
| `/track/:token` | Main | public |
| `/offer` | Main | DRIVER/BOTH |
| `/account` `/account/profile` `/account/my-rides` `/account/my-bookings` `/account/safety` `/account/driver` | Account | protected |
| `/account/driver` | Account | DRIVER/BOTH |
| `/admin/*` | Admin | ADMIN |

---

## 4. Known backend dependencies (documented, not faked)
1. **Notification list feed** — none. Documented above; UI degrades gracefully.
2. **Report-a-review** — none. Documented; UI explains the dependency.
3. External providers default to `none` (AI, maps, traffic, SMS, payments). AI assistant returns
   tool-based replies; when the LLM provider is unconfigured the backend still responds.
