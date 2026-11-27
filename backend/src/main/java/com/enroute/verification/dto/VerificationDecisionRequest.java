package com.enroute.verification.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** Admin decision on a driver verification request. */
public record VerificationDecisionRequest(
        @NotNull Boolean approve,
        @Size(max = 500) String note) {
}
