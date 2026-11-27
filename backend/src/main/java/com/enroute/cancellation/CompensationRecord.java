package com.enroute.cancellation;

import com.enroute.common.domain.Enums.CompensationStatus;
import com.enroute.common.persistence.CreatedEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;
import java.util.UUID;

@Entity
@Table(name = "compensation_records")
@Getter
@Setter
public class CompensationRecord extends CreatedEntity {

    @Column(name = "cancellation_id", nullable = false)
    private UUID cancellationId;

    @Column(name = "beneficiary_id", nullable = false)
    private UUID beneficiaryId;

    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal amount;

    @Column(nullable = false, length = 8)
    private String currency = "USD";

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 40)
    private CompensationStatus status = CompensationStatus.RECORDED_NOT_TRANSFERRED;

    @Column(nullable = false, length = 1000)
    private String explanation;
}
