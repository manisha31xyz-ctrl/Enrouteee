package com.enroute.verification;

import com.enroute.common.domain.Enums.VerificationStatus;
import com.enroute.common.persistence.CreatedEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.Setter;

import java.util.UUID;

@Entity
@Table(name = "verification_history")
@Getter
@Setter
public class VerificationHistory extends CreatedEntity {

    @Column(name = "driver_id", nullable = false)
    private UUID driverId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private VerificationStatus status;

    @Column(length = 500)
    private String note;

    @Column(name = "actor_id")
    private UUID actorId;
}
