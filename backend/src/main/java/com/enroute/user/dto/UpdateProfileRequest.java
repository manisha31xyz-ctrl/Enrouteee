package com.enroute.user.dto;

import com.enroute.common.domain.Enums.UserRole;
import jakarta.validation.constraints.Size;

/** Partial profile update — every field is optional. */
public record UpdateProfileRequest(
        @Size(max = 120) String fullName,
        @Size(max = 32) String phone,
        @Size(max = 300) String bio,
        @Size(max = 20) String gender,
        UserRole role) {
}
