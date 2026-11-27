package com.enroute.safety.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** Create/update payload for an emergency contact. */
public record EmergencyContactRequest(
        @NotBlank @Size(max = 120) String name,
        @NotBlank @Size(max = 32) String phone,
        @Email @Size(max = 255) String email,
        @Size(max = 60) String relationship) {
}
