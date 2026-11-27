# Database

- **Engine:** PostgreSQL 16 (with the PostGIS extension when `POSTGIS_ENABLED=true`).
- **Migrations:** Flyway, `backend/src/main/resources/db/migration`.
  - `V1__init.sql` — full schema (immutable; already applied everywhere).
  - `V2__postgis.sql` — spatial extension + indexes, only loaded by the `docker`
    profile (`spring.flyway.locations` includes `classpath:db/postgis`).
- **Mappings:** JPA/Hibernate with `ddl-auto: validate` outside tests, so entity
  mappings must stay in sync with the migrations.
- **Conventions:** entity `id` is a `UUID`; timestamps are `TIMESTAMPTZ` stored in UTC;
  monetary values are `NUMERIC(10,2)`.

## Tables

### Identity & auth
| Table | Purpose |
| --- | --- |
| `users` | Account core: name, email (unique), password hash, phone, bio, avatar, gender, primary role, verification flags, active flag, rating, total rides |
| `user_roles` | Additional roles per user (composite PK) |
| `refresh_tokens` | Hashed (`token_hash`, unique) rotating refresh tokens with expiry + `revoked` |
| `email_tokens` | Single-use tokens for verification / password reset (`purpose`, `used`) |

### Profiles & vehicles
| Table | Purpose |
| --- | --- |
| `vehicles` | Driver car: make/model/`year`/colour/plate/seats/type/`verified` |
| `driver_profiles` | One per driver: licence, `verification_status`, `trusted`, rejection reason |
| `driver_documents` | Uploaded verification documents (storage key + content type) |
| `verification_history` | Append-only audit of verification decisions (`actor_id`) |
| `emergency_contacts` | Per-user SOS recipients (max 10 enforced in service) |

### Rides & bookings
| Table | Purpose |
| --- | --- |
| `rides` | A journey: origin/destination (+lat/lng), timing, seats, price, preferences, `women_only`, `status`, `version` (optimistic lock), route explanation, actual start/end |
| `ride_stops` | Ordered intermediate stops for a ride |
| `bookings` | A passenger's reservation on a ride: seats, `total_price` snapshot, status |
| `cancellations` | Cancellation record: actor, role, minutes-before, `policy_code`, explanation, `disputed` flag |
| `compensation_records` | Compensation owed to a beneficiary: amount, currency, `status`, explanation |
| `payments` | Payment intents/attempts tied to a booking (provider-agnostic) |

### Pricing, reviews, AI
| Table | Purpose |
| --- | --- |
| `pricing_history` | Explainable pricing audit: base/demand/route adjustments → final price + data quality |
| `reviews` | Rating + optional sub-scores + comment, `visibility`, unique per (author, ride, target) |
| `review_analysis` | Fraud detection output: `label`, `risk_score`, `method`, explanation, sentiment, `admin_status` |
| `conversations` / `chat_messages` | Assistant conversation history (messages carry `role` + `source`) |
| `reliability_history` | Snapshot of a driver's reliability score, category, sample size, factors, method |

### Safety, tracking, ops
| Table | Purpose |
| --- | --- |
| `tracking_sessions` | Per-ride live-tracking session + hashed `share_token_hash`, expiry, `revoked` |
| `location_updates` | Driver GPS points (indexed by ride + recorded_at) |
| `safety_events` | SOS / incident records: type, note, tracking path, `notify_status` |
| `notifications` | Dispatch log: channel, type, subject, body, status, unique `dedup_key` |
| `contact_messages` | Public support form submissions |
| `audit_logs` | Admin/actor action audit trail: action, target type/id, detail |
| `route_feedback` | Post-ride route rating + comment |

## Enumerations (`com.enroute.common.domain.Enums`)

`UserRole` · `RideStatus` · `BookingStatus` · `PaymentStatus` · `CompensationStatus` ·
`VerificationStatus` · `ModerationStatus` · `ReviewVisibility` · `FraudLabel` ·
`ReliabilityCategory` · `NotificationStatus` · `LuggageSize`

Enum values are persisted as strings, so adding a value is backward compatible but
renaming/removing one requires a migration.

## Test database

Integration tests run against **H2 in PostgreSQL-compatibility mode**:

```
jdbc:h2:mem:enroute;MODE=PostgreSQL;DB_CLOSE_DELAY=-1;DATABASE_TO_LOWER=TRUE;NON_KEYWORDS=YEAR
```

Flyway is disabled and Hibernate uses `create-drop`. `NON_KEYWORDS=YEAR` is required
because H2 treats `YEAR` as a reserved word (PostgreSQL does not), while the `vehicles.year`
column name is valid on production. See `backend/src/test/resources/application-test.yml`.

## Migrations & schema changes

1. Never edit an applied migration (`V1__init.sql`, `V2__postgis.sql`).
2. Add a new `V<n>__description.sql` under `db/migration` (or `db/postgis` for spatial).
3. Keep the JPA entity in sync — `validate` will fail fast at startup otherwise.
