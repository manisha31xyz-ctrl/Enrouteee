package com.enroute.verification.dto;

import com.enroute.verification.DriverProfile;

import java.time.LocalDate;
import java.util.UUID;

/** Wire representation of a driver's verification profile. */
public record DriverProfileDto(
        UUID userId,
        String licenseNumber,
        LocalDate licenseExpiry,
        String verificationStatus,
        boolean trusted,
        String rejectionReason) {

    public static DriverProfileDto from(DriverProfile profile) {
        return new DriverProfileDto(
                profile.getUserId(),
                profile.getLicenseNumber(),
                profile.getLicenseExpiry(),
                profile.getVerificationStatus().name(),
                profile.isTrusted(),
                profile.getRejectionReason());
    }
}
