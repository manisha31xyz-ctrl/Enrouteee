package com.enroute.review;

import com.enroute.common.domain.Enums.FraudLabel;
import com.enroute.common.domain.Enums.ModerationStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ReviewAnalysisRepository extends JpaRepository<ReviewAnalysis, UUID> {

    Optional<ReviewAnalysis> findByReviewId(UUID reviewId);

    Page<ReviewAnalysis> findByAdminStatus(ModerationStatus adminStatus, Pageable pageable);

    List<ReviewAnalysis> findByLabelInAndAdminStatus(List<FraudLabel> labels, ModerationStatus adminStatus);

    long countByLabel(FraudLabel label);

    long countByAdminStatus(ModerationStatus adminStatus);
}
