package com.enroute.notification;

import com.enroute.common.domain.Enums.NotificationStatus;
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
@Table(name = "notifications")
@Getter
@Setter
public class Notification extends CreatedEntity {

    @Column(name = "user_id")
    private UUID userId;

    @Column(nullable = false, length = 20)
    private String channel;

    @Column(nullable = false, length = 60)
    private String type;

    @Column(length = 200)
    private String subject;

    @Column(nullable = false, length = 4000)
    private String body;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 40)
    private NotificationStatus status;

    @Column(name = "dedup_key", unique = true, length = 180)
    private String dedupKey;
}
