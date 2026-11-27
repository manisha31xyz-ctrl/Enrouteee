package com.enroute.user.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record VehicleRequest(
        @NotBlank @Size(max = 80) String make,
        @NotBlank @Size(max = 80) String model,
        @Min(1950) @Max(2100) int year,
        @NotBlank @Size(max = 40) String color,
        @NotBlank @Size(max = 32) String licensePlate,
        @Min(1) @Max(8) int seats,
        @Size(max = 40) String vehicleType) {
}
