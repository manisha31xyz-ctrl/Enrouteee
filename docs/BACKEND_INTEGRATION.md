# Backend Integration — Enroute Frontend ↔ Spring Boot

Every row below corresponds to a `// TODO [SPRING BOOT]` marker in the frontend source.
Base URL is `VITE_API_BASE_URL` (default `/api`, proxied to `http://localhost:8080` in dev).

Auth column: **yes** = requires `Authorization: Bearer <JWT>`.

## Auth

| File | Function | Endpoint | Method | Request body | Response body | Auth |
|---|---|---|---|---|---|---|
| `src/services/authService.js` | `register` | `/api/auth/register` | POST | `{ fullName, email, password, phone, role }` | `{ token, refreshToken, tokenType, user }` | no |
| `src/services/authService.js` | `login` | `/api/auth/login` | POST | `{ email, password }` | `{ token, refreshToken, tokenType, user }` | no |
| `src/services/authService.js` | `logout` | `/api/auth/logout` | POST | `{}` | `{ message }` | yes |
| `src/services/apiClient.js` | refresh interceptor | `/api/auth/refresh` | POST | `{ refreshToken }` | `{ token, refreshToken }` | no |

## Users / Profile

| File | Function | Endpoint | Method | Request body | Response body | Auth |
|---|---|---|---|---|---|---|
| `src/services/userService.js` | `getMe` | `/api/users/me` | GET | — | `UserDto` | yes |
| `src/services/userService.js` | `updateMe` | `/api/users/me` | PUT | `{ fullName, phone, bio, role }` | `UserDto` | yes |
| `src/services/userService.js` | `uploadAvatar` | `/api/users/me/avatar` | POST | `multipart/form-data` (`file`) | `{ avatarUrl }` | yes |
| `src/services/userService.js` | `upsertVehicle` | `/api/users/me/vehicle` | PUT | `{ make, model, year, color, licensePlate, seats }` | `VehicleDto` | yes |

## Rides

| File | Function | Endpoint | Method | Request body | Response body | Auth |
|---|---|---|---|---|---|---|
| `src/services/rideService.js` | `searchRides` | `/api/rides` | GET | query: `from, to, date, seats, instantBook, maxPrice, sort, page, size` | `Page<RideDto>` or `List<RideDto>` | no |
| `src/services/rideService.js` | `getRideById` | `/api/rides/{id}` | GET | — | `RideDto` | no |
| `src/services/rideService.js` | `createRide` | `/api/rides` | POST | `CreateRideRequestDto` | `RideDto` | yes (DRIVER/BOTH) |
| `src/services/rideService.js` | `updateRide` | `/api/rides/{id}` | PUT | `CreateRideRequestDto` | `RideDto` | yes (ride owner) |
| `src/services/rideService.js` | `deleteRide` | `/api/rides/{id}` | DELETE | — | `204` or `{ message }` | yes (ride owner) |
| `src/services/rideService.js` | `getMyRides` | `/api/rides/my` | GET | — | `List<RideDto>` (with nested bookings) | yes (DRIVER/BOTH) |
| `src/services/rideService.js` | `getPopularRoutes` | `/api/rides/popular` | GET | — | `List<{ origin, destination, startingPrice, activeCount }>` | no |

## Lookups

| File | Function | Endpoint | Method | Request body | Response body | Auth |
|---|---|---|---|---|---|---|
| `src/services/lookupService.js` | `getCities` | `/api/rides/cities` | GET | — | `List<String>` | no |
| `src/services/lookupService.js` | `getVehicleTypes` | `/api/rides/vehicle-types` | GET | — | `List<String>` | no |

## Bookings

| File | Function | Endpoint | Method | Request body | Response body | Auth |
|---|---|---|---|---|---|---|
| `src/services/bookingService.js` | `createBooking` | `/api/bookings` | POST | `{ rideId, seats, notes, paymentMethod }` | `BookingDto` | yes |
| `src/services/bookingService.js` | `getMyBookings` | `/api/bookings/my` | GET | — | `List<BookingDto>` | yes |
| `src/services/bookingService.js` | `getBookingById` | `/api/bookings/{id}` | GET | — | `BookingDto` | yes |
| `src/services/bookingService.js` | `cancelBooking` | `/api/bookings/{id}/cancel` | PATCH | — | `BookingDto` | yes (passenger) |
| `src/services/bookingService.js` | `acceptBooking` | `/api/bookings/{id}/accept` | PATCH | — | `BookingDto` | yes (ride driver) |
| `src/services/bookingService.js` | `rejectBooking` | `/api/bookings/{id}/reject` | PATCH | — | `BookingDto` | yes (ride driver) |

## Reviews

| File | Function | Endpoint | Method | Request body | Response body | Auth |
|---|---|---|---|---|---|---|
| `src/services/reviewService.js` | `createReview` | `/api/reviews` | POST | `{ rideId, targetUserId, rating, comment }` | `ReviewDto` | yes |
| `src/services/reviewService.js` | `getUserReviews` | `/api/reviews/user/{userId}` | GET | — | `List<ReviewDto>` | no |

## Support

| File | Function | Endpoint | Method | Request body | Response body | Auth |
|---|---|---|---|---|---|---|
| `src/services/supportService.js` | `submitContactForm` | `/api/contact` | POST | `{ name, email, subject, message }` | `{ message }` | no |

## Non-obvious backend requirements

| Area | Requirement | Where marked |
|---|---|---|
| CORS | Allow origin `http://localhost:5173` with `Authorization` header + credentials | `src/services/apiClient.js` |
| Error format | `@RestControllerAdvice` returning `{ status, message, errors: { field: message } }` | `src/services/apiClient.js`, `src/utils/formatters.js` |
| JWT validation | Validate Bearer token in a `OncePerRequestFilter` on protected endpoints → 401 | `src/services/apiClient.js` |
| Refresh token | Token rotation endpoint + refresh-token persistence/revocation | `src/services/apiClient.js`, `src/services/authService.js` |
| Role-based access | `@PreAuthorize` role checks (`DRIVER`, `BOTH`, owner checks) → 403 on mismatch | `src/context/AuthContext.jsx`, ride/booking services |
| Image upload | Multipart avatar upload + storage (S3 or local), returns public `avatarUrl` | `src/services/userService.js` |
| Pagination / sorting | Search + list endpoints accept `page`, `size`, `sort` and may return `Page<T>` | `src/services/rideService.js` |
| Seat integrity | Atomic seat deduction/restore on booking create/cancel/reject | `src/services/bookingService.js` |
