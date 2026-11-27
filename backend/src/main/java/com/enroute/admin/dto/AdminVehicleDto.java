package com.enroute.admin.dto;

import com.enroute.user.Vehicle;

import java.util.UUID;

/** Administrative view of a registered vehicle. */
public record AdminVehicleDto(
        UUID id,
        UUID userId,
        String make,
        String model,
        int year,
        String color,
        String licensePlate,
        int seats,
        String vehicleType,
        boolean verified) {

    public static AdminVehicleDto from(Vehicle vehicle) {
        if (vehicle == null) {
            return null;
        }
        return new AdminVehicleDto(
                vehicle.getId(),
                vehicle.getUserId(),
                vehicle.getMake(),
                vehicle.getModel(),
                vehicle.getYear(),
                vehicle.getColor(),
                vehicle.getLicensePlate(),
                vehicle.getSeats(),
                vehicle.getVehicleType(),
                vehicle.isVerified());
    }
}
