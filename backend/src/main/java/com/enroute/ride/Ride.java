package com.enroute.ride;

import com.enroute.common.domain.Enums.LuggageSize;
import com.enroute.common.domain.Enums.RideStatus;
import com.enroute.common.persistence.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.UUID;

@Entity
@Table(name = "rides")
@Getter
@Setter
public class Ride extends BaseEntity {

    @Column(name = "driver_id", nullable = false)
    private UUID driverId;

    @Column(name = "vehicle_id")
    private UUID vehicleId;

    @Column(nullable = false, length = 120)
    private String origin;

    @Column(nullable = false, length = 120)
    private String destination;

    @Column(name = "pickup_point", length = 255)
    private String pickupPoint;

    @Column(name = "dropoff_point", length = 255)
    private String dropoffPoint;

    @Column(name = "origin_lat")
    private Double originLat;

    @Column(name = "origin_lng")
    private Double originLng;

    @Column(name = "dest_lat")
    private Double destLat;

    @Column(name = "dest_lng")
    private Double destLng;

    @Column(name = "departure_time", nullable = false)
    private OffsetDateTime departureTime;

    @Column(name = "arrival_time")
    private OffsetDateTime arrivalTime;

    @Column(name = "duration_minutes")
    private Integer durationMinutes;

    @Column(name = "distance_miles")
    private Double distanceMiles;

    @Column(name = "available_seats", nullable = false)
    private int availableSeats;

    @Column(name = "total_seats", nullable = false)
    private int totalSeats;

    @Column(name = "price_per_seat", nullable = false, precision = 10, scale = 2)
    private BigDecimal pricePerSeat;

    @Column(name = "suggested_price", precision = 10, scale = 2)
    private BigDecimal suggestedPrice;

    @Column(name = "route_notes", length = 1000)
    private String routeNotes;

    @Column(name = "vehicle_type", length = 40)
    private String vehicleType;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private RideStatus status = RideStatus.SCHEDULED;

    @Column(name = "instant_book", nullable = false)
    private boolean instantBook;

    @Column(name = "smoking_allowed", nullable = false)
    private boolean smokingAllowed;

    @Column(name = "pets_allowed", nullable = false)
    private boolean petsAllowed;

    @Enumerated(EnumType.STRING)
    @Column(name = "luggage_size", length = 20)
    private LuggageSize luggageSize;

    @Column(name = "women_only", nullable = false)
    private boolean womenOnly = false;

    @Column(name = "traffic_source", length = 40)
    private String trafficSource;

    @Column(name = "route_explanation", length = 2000)
    private String routeExplanation;

    @Column(name = "actual_start")
    private OffsetDateTime actualStart;

    @Column(name = "actual_end")
    private OffsetDateTime actualEnd;

    @Version
    @Column(nullable = false)
    private Long version;
}
