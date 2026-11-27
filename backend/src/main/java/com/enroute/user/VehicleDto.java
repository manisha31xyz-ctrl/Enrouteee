package com.enroute.user;

import java.util.UUID;

/** Wire representation of a driver's registered vehicle. */
public record VehicleDto(
        UUID id,
        String make,
        String model,
        int year,
        String color,
        String licensePlate,
        int seats,
        String vehicleType,
        boolean verified) {

    public static VehicleDto from(Vehicle vehicle) {
        if (vehicle == null) {
            return null;
        }
        return new VehicleDto(
                vehicle.getId(),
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
