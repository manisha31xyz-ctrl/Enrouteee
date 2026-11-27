package com.enroute.pricing;

import com.enroute.common.persistence.CreatedEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;
import java.util.UUID;

@Entity
@Table(name = "pricing_history")
@Getter
@Setter
public class PricingHistory extends CreatedEntity {

    @Column(name = "ride_id")
    private UUID rideId;

    @Column(name = "base_price", precision = 10, scale = 2)
    private BigDecimal basePrice;

    @Column(name = "demand_adjust", precision = 10, scale = 2)
    private BigDecimal demandAdjust;

    @Column(name = "route_adjust", precision = 10, scale = 2)
    private BigDecimal routeAdjust;

    @Column(name = "final_price", precision = 10, scale = 2)
    private BigDecimal finalPrice;

    @Column(length = 2000)
    private String explanation;

    @Column(name = "data_quality", length = 40)
    private String dataQuality;
}
