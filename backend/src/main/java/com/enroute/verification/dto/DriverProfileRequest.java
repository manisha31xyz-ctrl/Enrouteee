package com.enroute.verification.dto;

import jakarta.validation.constraints.Size;

import java.time.LocalDate;

/** Payload for updating the authenticated driver's licence information. */
public record DriverProfileRequest(
        @Size(max = 64) String licenseNumber,
        LocalDate licenseExpiry) {
}
