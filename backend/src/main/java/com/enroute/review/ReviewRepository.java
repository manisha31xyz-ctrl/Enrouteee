package com.enroute.review;

import com.enroute.common.domain.Enums.FraudLabel;
import com.enroute.common.domain.Enums.ModerationStatus;
import com.enroute.common.domain.Enums.ReviewVisibility;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ReviewRepository extends JpaRepository<Review, UUID> {

    List<Review> findByTargetUserIdAndVisibilityOrderByCreatedAtDesc(UUID targetUserId, ReviewVisibility visibility);

    Page<Review> findByTargetUserId(UUID targetUserId, Pageable pageable);

    List<Review> findByAuthorIdOrderByCreatedAtDesc(UUID authorId);

    boolean existsByAuthorIdAndRideIdAndTargetUserId(UUID authorId, UUID rideId, UUID targetUserId);

    List<Review> findByRideId(UUID rideId);

    List<Review> findTop50ByOrderByCreatedAtDesc();
}
