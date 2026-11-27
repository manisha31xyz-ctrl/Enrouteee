package com.enroute.safety;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface SafetyEventRepository extends JpaRepository<SafetyEvent, UUID> {

    List<SafetyEvent> findByUserIdOrderByCreatedAtDesc(UUID userId);

    Page<SafetyEvent> findAllByOrderByCreatedAtDesc(Pageable pageable);

    long countByType(String type);
}
