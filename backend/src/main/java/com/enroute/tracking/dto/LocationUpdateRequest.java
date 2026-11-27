package com.enroute.tracking.dto;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;

import java.time.OffsetDateTime;

/**
 * A driver's GPS position report. {@code recordedAt} is the device timestamp and is
 * optional (the server clock is used when omitted); when supplied it is validated
 * against the configured maximum clock skew.
 */
public record LocationUpdateRequest(
        @NotNull @DecimalMin("-90.0") @DecimalMax("90.0") Double lat,
        @NotNull @DecimalMin("-180.0") @DecimalMax("180.0") Double lng,
        OffsetDateTime recordedAt) {
}
