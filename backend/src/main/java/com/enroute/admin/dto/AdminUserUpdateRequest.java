package com.enroute.admin.dto;

import jakarta.validation.constraints.Size;

/**
 * Administrative update to a user account. Both fields are optional; only supplied
 * values are applied. {@code role} must be one of PASSENGER, DRIVER, BOTH, ADMIN.
 */
public record AdminUserUpdateRequest(
        @Size(max = 20) String role,
        Boolean active) {
}
