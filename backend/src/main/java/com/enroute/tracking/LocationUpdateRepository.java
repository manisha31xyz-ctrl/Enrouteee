package com.enroute.tracking;

import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface LocationUpdateRepository extends JpaRepository<LocationUpdate, UUID> {

    List<LocationUpdate> findByRideIdOrderByRecordedAtDesc(UUID rideId, Pageable pageable);

    Optional<LocationUpdate> findFirstByRideIdOrderByRecordedAtDesc(UUID rideId);

    long deleteByRideId(UUID rideId);

    long deleteByRecordedAtBefore(OffsetDateTime cutoff);
}
