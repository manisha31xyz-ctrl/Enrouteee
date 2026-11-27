package com.enroute.admin.dto;

import com.enroute.user.User;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.UUID;

/** Administrative view of a user account (includes the mutable {@code active} flag). */
public record AdminUserDto(
        UUID id,
        String fullName,
        String email,
        String phone,
        String role,
        String gender,
        boolean active,
        boolean emailVerified,
        boolean phoneVerified,
        boolean idVerified,
        BigDecimal rating,
        int totalRides,
        OffsetDateTime createdAt) {

    public static AdminUserDto from(User user) {
        if (user == null) {
            return null;
        }
        return new AdminUserDto(
                user.getId(),
                user.getFullName(),
                user.getEmail(),
                user.getPhone(),
                user.getRole() == null ? null : user.getRole().name(),
                user.getGender(),
                user.isActive(),
                user.isEmailVerified(),
                user.isPhoneVerified(),
                user.isIdVerified(),
                user.getRating(),
                user.getTotalRides(),
                user.getCreatedAt());
    }
}
