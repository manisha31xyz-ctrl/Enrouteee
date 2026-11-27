package com.enroute.ai.reliability;

import com.enroute.common.domain.Enums.ReliabilityCategory;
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
@Table(name = "reliability_history")
@Getter
@Setter
public class ReliabilityHistory extends CreatedEntity {

    @Column(name = "driver_id", nullable = false)
    private UUID driverId;

    @Column(nullable = false, precision = 5, scale = 4)
    private BigDecimal score;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 40)
    private ReliabilityCategory category;

    @Column(name = "sample_size", nullable = false)
    private int sampleSize;

    @Column(nullable = false, length = 2000)
    private String factors;

    @Column(nullable = false, length = 40)
    private String method;
}
