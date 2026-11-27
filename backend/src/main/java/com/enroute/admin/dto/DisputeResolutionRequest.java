package com.enroute.admin.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/**
 * Admin resolution of a cancellation dispute.
 * {@code upheld} = the original cancellation policy was correct; {@code false} = the
 * dispute is accepted and the record is flagged for manual compensation review.
 */
public record DisputeResolutionRequest(
        @NotNull Boolean upheld,
        @Size(max = 500) String note) {
}
