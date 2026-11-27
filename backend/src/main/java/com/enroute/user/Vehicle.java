package com.enroute.user;

import com.enroute.common.persistence.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.Setter;

import java.util.UUID;

@Entity
@Table(name = "vehicles")
@Getter
@Setter
public class Vehicle extends BaseEntity {

    @Column(name = "user_id", nullable = false)
    private UUID userId;

    @Column(nullable = false, length = 80)
    private String make;

    @Column(nullable = false, length = 80)
    private String model;

    @Column(nullable = false)
    private int year;

    @Column(nullable = false, length = 40)
    private String color;

    @Column(name = "license_plate", nullable = false, length = 32)
    private String licensePlate;

    @Column(nullable = false)
    private int seats;

    @Column(name = "vehicle_type", length = 40)
    private String vehicleType;

    @Column(nullable = false)
    private boolean verified = false;
}
