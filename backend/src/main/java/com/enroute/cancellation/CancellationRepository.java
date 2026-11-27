package com.enroute.cancellation;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface CancellationRepository extends JpaRepository<Cancellation, UUID> {

    List<Cancellation> findByRideId(UUID rideId);

    List<Cancellation> findByActorIdOrderByCreatedAtDesc(UUID actorId);

    List<Cancellation> findByDisputedTrueOrderByCreatedAtDesc();

    long countByDisputedTrue();
}
