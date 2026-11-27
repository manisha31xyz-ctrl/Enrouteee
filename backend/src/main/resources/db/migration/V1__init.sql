CREATE TABLE users (
    id              UUID PRIMARY KEY,
    full_name       VARCHAR(120) NOT NULL,
    email           VARCHAR(255) NOT NULL UNIQUE,
    password_hash   VARCHAR(255) NOT NULL,
    phone           VARCHAR(32),
    bio             VARCHAR(300),
    avatar_url      VARCHAR(500),
    gender          VARCHAR(20),
    role            VARCHAR(20)  NOT NULL,
    email_verified  BOOLEAN      NOT NULL DEFAULT FALSE,
    phone_verified  BOOLEAN      NOT NULL DEFAULT FALSE,
    id_verified     BOOLEAN      NOT NULL DEFAULT FALSE,
    active          BOOLEAN      NOT NULL DEFAULT TRUE,
    rating          NUMERIC(3,2),
    total_rides     INTEGER      NOT NULL DEFAULT 0,
    created_at      TIMESTAMPTZ  NOT NULL,
    updated_at      TIMESTAMPTZ  NOT NULL
);

CREATE TABLE user_roles (
    user_id UUID        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    role    VARCHAR(20) NOT NULL,
    PRIMARY KEY (user_id, role)
);

CREATE TABLE refresh_tokens (
    id         UUID PRIMARY KEY,
    user_id    UUID         NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    token_hash VARCHAR(128) NOT NULL UNIQUE,
    expires_at TIMESTAMPTZ  NOT NULL,
    revoked    BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ  NOT NULL
);
CREATE INDEX idx_refresh_user ON refresh_tokens (user_id);

CREATE TABLE email_tokens (
    id         UUID PRIMARY KEY,
    user_id    UUID         NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    purpose    VARCHAR(32)  NOT NULL,
    token_hash VARCHAR(128) NOT NULL UNIQUE,
    expires_at TIMESTAMPTZ  NOT NULL,
    used       BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ  NOT NULL
);

CREATE TABLE vehicles (
    id            UUID PRIMARY KEY,
    user_id       UUID         NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    make          VARCHAR(80)  NOT NULL,
    model         VARCHAR(80)  NOT NULL,
    year          INTEGER      NOT NULL,
    color         VARCHAR(40)  NOT NULL,
    license_plate VARCHAR(32)  NOT NULL,
    seats         INTEGER      NOT NULL,
    vehicle_type  VARCHAR(40),
    verified      BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at    TIMESTAMPTZ  NOT NULL,
    updated_at    TIMESTAMPTZ  NOT NULL
);
CREATE INDEX idx_vehicles_user ON vehicles (user_id);

CREATE TABLE driver_profiles (
    id                  UUID PRIMARY KEY,
    user_id             UUID         NOT NULL UNIQUE REFERENCES users (id) ON DELETE CASCADE,
    license_number      VARCHAR(64),
    license_expiry      DATE,
    verification_status VARCHAR(20)  NOT NULL,
    trusted             BOOLEAN      NOT NULL DEFAULT FALSE,
    rejection_reason    VARCHAR(500),
    created_at          TIMESTAMPTZ  NOT NULL,
    updated_at          TIMESTAMPTZ  NOT NULL
);

CREATE TABLE driver_documents (
    id           UUID PRIMARY KEY,
    driver_id    UUID         NOT NULL REFERENCES driver_profiles (id) ON DELETE CASCADE,
    doc_type     VARCHAR(40)  NOT NULL,
    storage_key  VARCHAR(500) NOT NULL,
    content_type VARCHAR(80)  NOT NULL,
    created_at   TIMESTAMPTZ  NOT NULL
);

CREATE TABLE verification_history (
    id         UUID PRIMARY KEY,
    driver_id  UUID         NOT NULL REFERENCES driver_profiles (id) ON DELETE CASCADE,
    status     VARCHAR(20)  NOT NULL,
    note       VARCHAR(500),
    actor_id   UUID REFERENCES users (id),
    created_at TIMESTAMPTZ  NOT NULL
);

CREATE TABLE emergency_contacts (
    id           UUID PRIMARY KEY,
    user_id      UUID         NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    name         VARCHAR(120) NOT NULL,
    phone        VARCHAR(32)  NOT NULL,
    email        VARCHAR(255),
    relationship VARCHAR(60),
    created_at   TIMESTAMPTZ  NOT NULL
);
CREATE INDEX idx_emergency_user ON emergency_contacts (user_id);

CREATE TABLE rides (
    id               UUID PRIMARY KEY,
    driver_id        UUID           NOT NULL REFERENCES users (id),
    vehicle_id       UUID REFERENCES vehicles (id),
    origin           VARCHAR(120)   NOT NULL,
    destination      VARCHAR(120)   NOT NULL,
    pickup_point     VARCHAR(255),
    dropoff_point    VARCHAR(255),
    origin_lat       DOUBLE PRECISION,
    origin_lng       DOUBLE PRECISION,
    dest_lat         DOUBLE PRECISION,
    dest_lng         DOUBLE PRECISION,
    departure_time   TIMESTAMPTZ    NOT NULL,
    arrival_time     TIMESTAMPTZ,
    duration_minutes INTEGER,
    distance_miles   DOUBLE PRECISION,
    available_seats  INTEGER        NOT NULL,
    total_seats      INTEGER        NOT NULL,
    price_per_seat   NUMERIC(10, 2) NOT NULL,
    suggested_price  NUMERIC(10, 2),
    route_notes      VARCHAR(1000),
    vehicle_type     VARCHAR(40),
    status           VARCHAR(20)    NOT NULL,
    instant_book     BOOLEAN        NOT NULL,
    smoking_allowed  BOOLEAN        NOT NULL,
    pets_allowed     BOOLEAN        NOT NULL,
    luggage_size     VARCHAR(20),
    women_only       BOOLEAN        NOT NULL DEFAULT FALSE,
    traffic_source   VARCHAR(40),
    route_explanation VARCHAR(2000),
    actual_start     TIMESTAMPTZ,
    actual_end       TIMESTAMPTZ,
    version          BIGINT         NOT NULL DEFAULT 0,
    created_at       TIMESTAMPTZ    NOT NULL,
    updated_at       TIMESTAMPTZ    NOT NULL
);
CREATE INDEX idx_rides_driver ON rides (driver_id);
CREATE INDEX idx_rides_departure ON rides (departure_time);
CREATE INDEX idx_rides_status ON rides (status);
CREATE INDEX idx_rides_origin ON rides (lower(origin));
CREATE INDEX idx_rides_destination ON rides (lower(destination));

CREATE TABLE ride_stops (
    id         UUID PRIMARY KEY,
    ride_id    UUID         NOT NULL REFERENCES rides (id) ON DELETE CASCADE,
    stop_order INTEGER      NOT NULL,
    name       VARCHAR(160) NOT NULL,
    lat        DOUBLE PRECISION,
    lng        DOUBLE PRECISION
);

CREATE TABLE bookings (
    id             UUID PRIMARY KEY,
    ride_id        UUID           NOT NULL REFERENCES rides (id),
    passenger_id   UUID           NOT NULL REFERENCES users (id),
    seats_booked   INTEGER        NOT NULL,
    total_price    NUMERIC(10, 2) NOT NULL,
    notes          VARCHAR(500),
    payment_method VARCHAR(40),
    status         VARCHAR(20)    NOT NULL,
    created_at     TIMESTAMPTZ    NOT NULL,
    updated_at     TIMESTAMPTZ    NOT NULL
);
CREATE INDEX idx_bookings_ride ON bookings (ride_id);
CREATE INDEX idx_bookings_passenger ON bookings (passenger_id);

CREATE TABLE cancellations (
    id                  UUID PRIMARY KEY,
    booking_id          UUID REFERENCES bookings (id),
    ride_id             UUID        NOT NULL REFERENCES rides (id),
    actor_id            UUID        NOT NULL REFERENCES users (id),
    actor_role          VARCHAR(20) NOT NULL,
    reason              VARCHAR(500),
    minutes_before      INTEGER,
    policy_code         VARCHAR(60) NOT NULL,
    explanation         VARCHAR(1000) NOT NULL,
    disputed            BOOLEAN     NOT NULL DEFAULT FALSE,
    created_at          TIMESTAMPTZ NOT NULL
);

CREATE TABLE compensation_records (
    id              UUID PRIMARY KEY,
    cancellation_id UUID           NOT NULL REFERENCES cancellations (id),
    beneficiary_id  UUID           NOT NULL REFERENCES users (id),
    amount          NUMERIC(10, 2) NOT NULL,
    currency        VARCHAR(8)     NOT NULL DEFAULT 'USD',
    status          VARCHAR(40)    NOT NULL,
    explanation     VARCHAR(1000)  NOT NULL,
    created_at      TIMESTAMPTZ    NOT NULL
);

CREATE TABLE payments (
    id         UUID PRIMARY KEY,
    booking_id UUID           NOT NULL REFERENCES bookings (id),
    amount     NUMERIC(10, 2) NOT NULL,
    currency   VARCHAR(8)     NOT NULL DEFAULT 'USD',
    method     VARCHAR(40),
    provider   VARCHAR(40)    NOT NULL,
    status     VARCHAR(40)    NOT NULL,
    reference  VARCHAR(120),
    detail     VARCHAR(500),
    created_at TIMESTAMPTZ    NOT NULL
);

CREATE TABLE pricing_history (
    id              UUID PRIMARY KEY,
    ride_id         UUID REFERENCES rides (id),
    base_price      NUMERIC(10, 2),
    demand_adjust   NUMERIC(10, 2),
    route_adjust    NUMERIC(10, 2),
    final_price     NUMERIC(10, 2),
    explanation     VARCHAR(2000),
    data_quality    VARCHAR(40),
    created_at      TIMESTAMPTZ NOT NULL
);

CREATE TABLE reviews (
    id             UUID PRIMARY KEY,
    ride_id        UUID         NOT NULL REFERENCES rides (id),
    booking_id     UUID REFERENCES bookings (id),
    author_id      UUID         NOT NULL REFERENCES users (id),
    target_user_id UUID         NOT NULL REFERENCES users (id),
    rating         INTEGER      NOT NULL,
    punctuality    INTEGER,
    driving        INTEGER,
    communication  INTEGER,
    comfort        INTEGER,
    safety         INTEGER,
    route_score    INTEGER,
    comment        VARCHAR(2000) NOT NULL,
    visibility     VARCHAR(32)  NOT NULL,
    created_at     TIMESTAMPTZ  NOT NULL,
    CONSTRAINT uq_review_once UNIQUE (author_id, ride_id, target_user_id)
);
CREATE INDEX idx_reviews_target ON reviews (target_user_id);

CREATE TABLE review_analysis (
    id          UUID PRIMARY KEY,
    review_id   UUID          NOT NULL UNIQUE REFERENCES reviews (id) ON DELETE CASCADE,
    label       VARCHAR(40)   NOT NULL,
    risk_score  NUMERIC(5, 4) NOT NULL,
    method      VARCHAR(40)   NOT NULL,
    explanation VARCHAR(2000) NOT NULL,
    sentiment   VARCHAR(20),
    admin_status VARCHAR(20)  NOT NULL,
    created_at  TIMESTAMPTZ   NOT NULL
);

CREATE TABLE conversations (
    id         UUID PRIMARY KEY,
    user_id    UUID        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL
);

CREATE TABLE chat_messages (
    id              UUID PRIMARY KEY,
    conversation_id UUID         NOT NULL REFERENCES conversations (id) ON DELETE CASCADE,
    role            VARCHAR(20)  NOT NULL,
    content         VARCHAR(8000) NOT NULL,
    source          VARCHAR(20),
    created_at      TIMESTAMPTZ  NOT NULL
);

CREATE TABLE notifications (
    id         UUID PRIMARY KEY,
    user_id    UUID REFERENCES users (id),
    channel    VARCHAR(20)  NOT NULL,
    type       VARCHAR(60)  NOT NULL,
    subject    VARCHAR(200),
    body       VARCHAR(4000) NOT NULL,
    status     VARCHAR(40)  NOT NULL,
    dedup_key  VARCHAR(180) UNIQUE,
    created_at TIMESTAMPTZ  NOT NULL
);
CREATE INDEX idx_notifications_user ON notifications (user_id);

CREATE TABLE contact_messages (
    id         UUID PRIMARY KEY,
    name       VARCHAR(120) NOT NULL,
    email      VARCHAR(255) NOT NULL,
    subject    VARCHAR(200) NOT NULL,
    message    VARCHAR(4000) NOT NULL,
    created_at TIMESTAMPTZ  NOT NULL
);

CREATE TABLE tracking_sessions (
    id         UUID PRIMARY KEY,
    ride_id    UUID         NOT NULL REFERENCES rides (id),
    share_token_hash VARCHAR(128) UNIQUE,
    expires_at TIMESTAMPTZ,
    revoked    BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ  NOT NULL
);

CREATE TABLE location_updates (
    id          UUID PRIMARY KEY,
    ride_id     UUID        NOT NULL REFERENCES rides (id),
    driver_id   UUID        NOT NULL REFERENCES users (id),
    lat         DOUBLE PRECISION NOT NULL,
    lng         DOUBLE PRECISION NOT NULL,
    recorded_at TIMESTAMPTZ NOT NULL,
    created_at  TIMESTAMPTZ NOT NULL
);
CREATE INDEX idx_location_ride_time ON location_updates (ride_id, recorded_at);

CREATE TABLE safety_events (
    id              UUID PRIMARY KEY,
    user_id         UUID         NOT NULL REFERENCES users (id),
    ride_id         UUID REFERENCES rides (id),
    type            VARCHAR(40)  NOT NULL,
    note            VARCHAR(1000),
    tracking_path   VARCHAR(200),
    notify_status   VARCHAR(40)  NOT NULL,
    created_at      TIMESTAMPTZ  NOT NULL
);

CREATE TABLE reliability_history (
    id          UUID PRIMARY KEY,
    driver_id   UUID          NOT NULL REFERENCES users (id),
    score       NUMERIC(5, 4) NOT NULL,
    category    VARCHAR(40)   NOT NULL,
    sample_size INTEGER       NOT NULL,
    factors     VARCHAR(2000) NOT NULL,
    method      VARCHAR(40)   NOT NULL,
    created_at  TIMESTAMPTZ   NOT NULL
);

CREATE TABLE audit_logs (
    id          UUID PRIMARY KEY,
    actor_id    UUID REFERENCES users (id),
    action      VARCHAR(80)  NOT NULL,
    target_type VARCHAR(60),
    target_id   VARCHAR(64),
    detail      VARCHAR(2000),
    created_at  TIMESTAMPTZ  NOT NULL
);

CREATE TABLE route_feedback (
    id         UUID PRIMARY KEY,
    ride_id    UUID        NOT NULL REFERENCES rides (id),
    user_id    UUID        NOT NULL REFERENCES users (id),
    rating     INTEGER     NOT NULL,
    comment    VARCHAR(500),
    created_at TIMESTAMPTZ NOT NULL
);
