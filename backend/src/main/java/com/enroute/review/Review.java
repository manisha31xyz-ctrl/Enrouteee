package com.enroute.review;

import com.enroute.common.domain.Enums.ReviewVisibility;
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
@Table(name = "reviews")
@Getter
@Setter
public class Review extends CreatedEntity {

    @Column(name = "ride_id", nullable = false)
    private UUID rideId;

    @Column(name = "booking_id")
    private UUID bookingId;

    @Column(name = "author_id", nullable = false)
    private UUID authorId;

    @Column(name = "target_user_id", nullable = false)
    private UUID targetUserId;

    @Column(nullable = false)
    private int rating;

    private Integer punctuality;
    private Integer driving;
    private Integer communication;
    private Integer comfort;
    private Integer safety;

    @Column(name = "route_score")
    private Integer routeScore;

    @Column(nullable = false, length = 2000)
    private String comment;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 32)
    private ReviewVisibility visibility = ReviewVisibility.PUBLIC;
}
