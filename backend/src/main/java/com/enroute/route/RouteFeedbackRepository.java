package com.enroute.route;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.UUID;

public interface RouteFeedbackRepository extends JpaRepository<RouteFeedback, UUID> {

    List<RouteFeedback> findByRideId(UUID rideId);

    List<RouteFeedback> findByRideIdOrderByCreatedAtDesc(UUID rideId);

    boolean existsByRideIdAndUserId(UUID rideId, UUID userId);

    @Query("select avg(r.rating) from RouteFeedback r where r.rideId = :rideId")
    Double averageRatingForRide(@Param("rideId") UUID rideId);
}
