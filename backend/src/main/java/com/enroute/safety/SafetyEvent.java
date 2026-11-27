package com.enroute.safety;

import com.enroute.common.persistence.CreatedEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.Setter;

import java.util.UUID;

@Entity
@Table(name = "safety_events")
@Getter
@Setter
public class SafetyEvent extends CreatedEntity {

    @Column(name = "user_id", nullable = false)
    private UUID userId;

    @Column(name = "ride_id")
    private UUID rideId;

    @Column(nullable = false, length = 40)
    private String type;

    @Column(length = 1000)
    private String note;

    @Column(name = "tracking_path", length = 200)
    private String trackingPath;

    /** JSON-encoded per-recipient delivery status, e.g. {"EMAIL":"SENT","SMS":"SKIPPED_NOT_CONFIGURED"}. */
    @Column(name = "notify_status", nullable = false, length = 40)
    private String notifyStatus;
}
