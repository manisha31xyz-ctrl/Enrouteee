package com.enroute.admin.dto;

import java.math.BigDecimal;
import java.time.OffsetDateTime;

/**
 * Platform-wide analytics snapshot. Every field is a real count/sum read from the
 * database at request time — no estimated or placeholder numbers.
 */
public record AnalyticsDto(
        long totalUsers,
        long drivers,
        long passengers,
        long ridesTotal,
        long ridesScheduled,
        long ridesInProgress,
        long ridesCompleted,
        long ridesCancelled,
        long bookingsTotal,
        long bookingsPending,
        long bookingsConfirmed,
        long bookingsCompleted,
        long bookingsCancelled,
        BigDecimal confirmedRevenue,
        long vehiclesTotal,
        long vehiclesVerified,
        long verificationsPending,
        long verificationsApproved,
        long verificationsRejected,
        long verificationsSuspended,
        long reviewsTotal,
        long reviewsFlagged,
        long reviewsGenuine,
        long reviewsSuspicious,
        long reviewsPotentiallyFraudulent,
        long disputedCancellations,
        long compensationRecords,
        long safetyEventsTotal,
        long sosEvents,
        long incidentReports,
        OffsetDateTime generatedAt) {
}
