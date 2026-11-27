package com.enroute.admin.dto;

import jakarta.validation.constraints.NotNull;

/** Admin decision to verify or un-verify a vehicle. */
public record VehicleVerificationRequest(@NotNull Boolean verified) {
}
