package com.enroute.ai.reliability;

import com.enroute.ai.reliability.dto.ReliabilityDto;
import com.enroute.common.domain.Enums.ReliabilityCategory;
import com.enroute.common.domain.Enums.RideStatus;
import com.enroute.common.exception.ApiException;
import com.enroute.config.AppProperties;
import com.enroute.ride.RideRepository;
import com.enroute.user.User;
import com.enroute.user.UserRepository;
import com.enroute.verification.VerificationService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

/**
 * Explainable baseline driver-reliability scoring.
 *
 * <p>The score is a transparent weighted combination of observable history:
 * cancellation behaviour, passenger ratings and verification status. When there is not
 * enough history the score is still reported but labelled {@code INSUFFICIENT_HISTORY}
 * so it is never mistaken for a confident prediction. No trained model is claimed.
 */
@Service
public class ReliabilityService {

    public static final String METHOD = "baseline-weighted-v1";

    private final RideRepository rides;
    private final UserRepository users;
    private final ReliabilityHistoryRepository history;
    private final VerificationService verificationService;
    private final AppProperties properties;

    public ReliabilityService(RideRepository rides,
                              UserRepository users,
                              ReliabilityHistoryRepository history,
                              VerificationService verificationService,
                              AppProperties properties) {
        this.rides = rides;
        this.users = users;
        this.history = history;
        this.verificationService = verificationService;
        this.properties = properties;
    }

    /** Computes the score and persists an auditable history row. */
    @Transactional
    public ReliabilityDto score(UUID driverId) {
        User driver = users.findById(driverId).orElseThrow(() -> ApiException.notFound("Driver not found"));
        ReliabilityDto dto = compute(driverId, driver);
        persist(dto);
        return dto;
    }

    /** Computes the score without persisting — used for bulk ranking / route scoring. */
    @Transactional(readOnly = true)
    public ReliabilityDto peek(UUID driverId) {
        User driver = users.findById(driverId).orElseThrow(() -> ApiException.notFound("Driver not found"));
        return compute(driverId, driver);
    }

    /** Returns the most recently persisted score, computing (and persisting) if none exists. */
    @Transactional
    public ReliabilityDto latest(UUID driverId) {
        return history.findFirstByDriverIdOrderByCreatedAtDesc(driverId)
                .<ReliabilityDto>map(h -> new ReliabilityDto(
                        h.getDriverId(),
                        h.getScore(),
                        h.getCategory().name(),
                        h.getSampleSize(),
                        List.of(h.getFactors().split("; ")),
                        h.getMethod(),
                        "Most recent persisted reliability assessment."))
                .orElseGet(() -> score(driverId));
    }

    private ReliabilityDto compute(UUID driverId, User driver) {
        long total = rides.countByDriverId(driverId);
        long completed = rides.countByDriverIdAndStatus(driverId, RideStatus.COMPLETED);
        long cancelled = rides.countByDriverIdAndStatus(driverId, RideStatus.CANCELLED);

        int sampleSize = (int) completed;
        double cancellationRate = total > 0 ? (double) cancelled / total : 0.0;
        boolean verified = verificationService.isVerified(driverId);

        Double rating = driver.getRating() != null ? driver.getRating().doubleValue() : null;
        double ratingComponent = rating != null ? rating / 5.0 : 0.70; // documented neutral default
        double cancellationComponent = 1.0 - Math.min(1.0, cancellationRate);
        double verificationComponent = verified ? 1.0 : 0.60;

        double rawScore = 0.40 * cancellationComponent + 0.40 * ratingComponent + 0.20 * verificationComponent;
        BigDecimal score = BigDecimal.valueOf(rawScore).setScale(4, RoundingMode.HALF_UP);

        ReliabilityCategory category;
        if (sampleSize < properties.getReliability().getMinSamples()) {
            category = ReliabilityCategory.INSUFFICIENT_HISTORY;
        } else if (rawScore < 0.50) {
            category = ReliabilityCategory.LOW;
        } else if (rawScore < 0.75) {
            category = ReliabilityCategory.MEDIUM;
        } else {
            category = ReliabilityCategory.HIGH;
        }

        List<String> factors = new ArrayList<>();
        factors.add(completed + " completed ride(s) out of " + total + " published");
        factors.add(String.format("Cancellation rate %.1f%%", cancellationRate * 100));
        factors.add(rating != null
                ? String.format("Average passenger rating %.2f/5", rating)
                : "No passenger ratings yet (neutral default 0.70 applied)");
        factors.add(verified ? "Driver identity is verified" : "Driver identity is not yet verified");
        factors.add("Requires at least " + properties.getReliability().getMinSamples()
                + " completed ride(s) for a confident category");

        String explanation = "Weighted baseline: 40% cancellation behaviour, 40% passenger rating, "
                + "20% verification. " + (category == ReliabilityCategory.INSUFFICIENT_HISTORY
                ? "History is below the confidence threshold, so the category is INSUFFICIENT_HISTORY."
                : "Category derived from the weighted score.");

        return new ReliabilityDto(driverId, score, category.name(), sampleSize, factors, METHOD, explanation);
    }

    private void persist(ReliabilityDto dto) {
        ReliabilityHistory record = new ReliabilityHistory();
        record.setDriverId(dto.driverId());
        record.setScore(dto.score());
        record.setCategory(ReliabilityCategory.valueOf(dto.category()));
        record.setSampleSize(dto.sampleSize());
        record.setFactors(String.join("; ", dto.factors()));
        record.setMethod(METHOD);
        history.save(record);
    }
}
