package com.enroute.safety.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.util.UUID;

/** Non-emergency safety report (e.g. a driver/rider made the user feel unsafe). */
public record SafetyReportRequest(
        UUID rideId,
        UUID targetUserId,
        @NotBlank @Size(max = 60) String category,
        @NotBlank @Size(max = 1000) String description) {
}
