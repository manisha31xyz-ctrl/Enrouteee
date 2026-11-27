package com.enroute.user;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface VehicleRepository extends JpaRepository<Vehicle, UUID> {

    List<Vehicle> findByUserIdOrderByCreatedAtAsc(UUID userId);

    Optional<Vehicle> findFirstByUserIdOrderByCreatedAtAsc(UUID userId);

    long countByVerifiedTrue();

    Page<Vehicle> findByVerified(boolean verified, Pageable pageable);
}
