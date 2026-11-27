package com.enroute.pricing;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface PricingHistoryRepository extends JpaRepository<PricingHistory, UUID> {

    List<PricingHistory> findByRideIdOrderByCreatedAtDesc(UUID rideId);

    List<PricingHistory> findTop200ByOrderByCreatedAtDesc();
}
