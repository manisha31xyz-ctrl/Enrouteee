package com.enroute.common.domain;

public final class Enums {
    private Enums() {}

    public enum UserRole { PASSENGER, DRIVER, BOTH, ADMIN }
    public enum RideStatus { SCHEDULED, IN_PROGRESS, COMPLETED, CANCELLED }
    public enum BookingStatus { PENDING, CONFIRMED, REJECTED, CANCELLED, COMPLETED }
    public enum VerificationStatus { PENDING, APPROVED, REJECTED, SUSPENDED }
    public enum LuggageSize { SMALL, MEDIUM, LARGE }
    public enum ReviewVisibility { PUBLIC, HIDDEN_PENDING, HIDDEN }
    public enum FraudLabel { GENUINE_LIKELY, SUSPICIOUS, POTENTIALLY_FRAUDULENT }
    public enum ReliabilityCategory { INSUFFICIENT_HISTORY, LOW, MEDIUM, HIGH }
    public enum ModerationStatus { PENDING, APPROVED, REJECTED }
    public enum PaymentStatus { NOT_COLLECTED, RECORDED, FAILED }
    public enum CompensationStatus { RECORDED_NOT_TRANSFERRED, WAIVED, REVIEW }
    public enum NotificationStatus { SENT, SKIPPED_NOT_CONFIGURED, FAILED }
}
