package com.enroute.admin.dto;

import com.enroute.review.Review;
import com.enroute.review.ReviewAnalysis;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.UUID;

/**
 * Review combined with its automated fraud analysis, as surfaced to moderators.
 * The analysis fields are produced by {@code ReviewFraudDetector} (heuristic, explained).
 */
public record AdminReviewDto(
        UUID reviewId,
        UUID rideId,
        UUID authorId,
        UUID targetUserId,
        int rating,
        String comment,
        String visibility,
        String fraudLabel,
        BigDecimal riskScore,
        String method,
        String explanation,
        String sentiment,
        String adminStatus,
        OffsetDateTime createdAt) {

    public static AdminReviewDto from(Review review, ReviewAnalysis analysis) {
        return new AdminReviewDto(
                review.getId(),
                review.getRideId(),
                review.getAuthorId(),
                review.getTargetUserId(),
                review.getRating(),
                review.getComment(),
                review.getVisibility().name(),
                analysis == null ? null : analysis.getLabel().name(),
                analysis == null ? null : analysis.getRiskScore(),
                analysis == null ? null : analysis.getMethod(),
                analysis == null ? null : analysis.getExplanation(),
                analysis == null ? null : analysis.getSentiment(),
                analysis == null ? null : analysis.getAdminStatus().name(),
                review.getCreatedAt());
    }
}
