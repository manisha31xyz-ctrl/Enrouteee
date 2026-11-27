package com.enroute.tracking;

import org.springframework.data.jpa.repository.JpaRepository;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface TrackingSessionRepository extends JpaRepository<TrackingSession, UUID> {

    Optional<TrackingSession> findByRideIdAndRevokedFalse(UUID rideId);

    Optional<TrackingSession> findByShareTokenHashAndRevokedFalse(String shareTokenHash);

    List<TrackingSession> findByRideId(UUID rideId);

    List<TrackingSession> findByRevokedFalseAndExpiresAtBefore(OffsetDateTime cutoff);
}
