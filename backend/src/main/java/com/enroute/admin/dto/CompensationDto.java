package com.enroute.admin.dto;

import com.enroute.cancellation.CompensationRecord;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.UUID;

/**
 * Administrative view of a compensation row. {@code status} is explicit — money is
 * never transferred automatically by the platform.
 */
public record CompensationDto(
        UUID id,
        UUID cancellationId,
        UUID beneficiaryId,
        BigDecimal amount,
        String currency,
        String status,
        String explanation,
        OffsetDateTime createdAt) {

    public static CompensationDto from(CompensationRecord record) {
        if (record == null) {
            return null;
        }
        return new CompensationDto(
                record.getId(),
                record.getCancellationId(),
                record.getBeneficiaryId(),
                record.getAmount(),
                record.getCurrency(),
                record.getStatus().name(),
                record.getExplanation(),
                record.getCreatedAt());
    }
}
