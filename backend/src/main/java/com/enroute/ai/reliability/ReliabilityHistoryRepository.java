package com.enroute.ai.reliability;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ReliabilityHistoryRepository extends JpaRepository<ReliabilityHistory, UUID> {

    Optional<ReliabilityHistory> findFirstByDriverIdOrderByCreatedAtDesc(UUID driverId);

    List<ReliabilityHistory> findByDriverIdOrderByCreatedAtDesc(UUID driverId);
}
