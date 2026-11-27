package com.enroute.cancellation;

import com.enroute.common.domain.Enums.PaymentStatus;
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
@Table(name = "payments")
@Getter
@Setter
public class Payment extends CreatedEntity {

    @Column(name = "booking_id", nullable = false)
    private UUID bookingId;

    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal amount;

    @Column(nullable = false, length = 8)
    private String currency = "USD";

    @Column(length = 40)
    private String method;

    @Column(nullable = false, length = 40)
    private String provider = "none";

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 40)
    private PaymentStatus status = PaymentStatus.NOT_COLLECTED;

    @Column(length = 120)
    private String reference;

    @Column(length = 500)
    private String detail;
}
