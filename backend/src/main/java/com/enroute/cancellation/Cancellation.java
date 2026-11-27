package com.enroute.cancellation;

import com.enroute.common.persistence.CreatedEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.Setter;

import java.util.UUID;

@Entity
@Table(name = "cancellations")
@Getter
@Setter
public class Cancellation extends CreatedEntity {

    @Column(name = "booking_id")
    private UUID bookingId;

    @Column(name = "ride_id", nullable = false)
    private UUID rideId;

    @Column(name = "actor_id", nullable = false)
    private UUID actorId;

    @Column(name = "actor_role", nullable = false, length = 20)
    private String actorRole;

    @Column(length = 500)
    private String reason;

    @Column(name = "minutes_before")
    private Integer minutesBefore;

    @Column(name = "policy_code", nullable = false, length = 60)
    private String policyCode;

    @Column(nullable = false, length = 1000)
    private String explanation;

    @Column(nullable = false)
    private boolean disputed = false;
}
