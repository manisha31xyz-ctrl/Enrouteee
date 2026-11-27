package com.enroute.review;

import com.enroute.common.domain.Enums.FraudLabel;
import com.enroute.common.domain.Enums.ModerationStatus;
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
@Table(name = "review_analysis")
@Getter
@Setter
public class ReviewAnalysis extends CreatedEntity {

    @Column(name = "review_id", nullable = false, unique = true)
    private UUID reviewId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 40)
    private FraudLabel label;

    @Column(name = "risk_score", nullable = false, precision = 5, scale = 4)
    private BigDecimal riskScore;

    @Column(nullable = false, length = 40)
    private String method;

    @Column(nullable = false, length = 2000)
    private String explanation;

    @Column(length = 20)
    private String sentiment;

    @Enumerated(EnumType.STRING)
    @Column(name = "admin_status", nullable = false, length = 20)
    private ModerationStatus adminStatus = ModerationStatus.PENDING;
}
