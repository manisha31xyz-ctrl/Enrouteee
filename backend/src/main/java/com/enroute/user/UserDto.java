package com.enroute.user;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.UUID;

/**
 * Public user profile shape consumed by the frontend
 * ({@code src/services/types.js → UserDto}).
 */
public record UserDto(
        UUID id,
        String fullName,
        String email,
        String phone,
        String bio,
        String avatarUrl,
        String gender,
        String role,
        boolean emailVerified,
        boolean phoneVerified,
        boolean idVerified,
        BigDecimal rating,
        int totalRides,
        VehicleDto vehicle,
        OffsetDateTime createdAt) {

    public static UserDto from(User user, Vehicle vehicle) {
        return new UserDto(
                user.getId(),
                user.getFullName(),
                user.getEmail(),
                user.getPhone(),
                user.getBio(),
                user.getAvatarUrl(),
                user.getGender(),
                user.getRole() == null ? null : user.getRole().name(),
                user.isEmailVerified(),
                user.isPhoneVerified(),
                user.isIdVerified(),
                user.getRating(),
                user.getTotalRides(),
                VehicleDto.from(vehicle),
                user.getCreatedAt());
    }
}
