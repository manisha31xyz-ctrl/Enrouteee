package com.enroute.safety.dto;

import com.enroute.safety.EmergencyContact;

import java.time.OffsetDateTime;
import java.util.UUID;

/** Wire representation of an emergency contact (owner-scoped). */
public record EmergencyContactDto(
        UUID id,
        String name,
        String phone,
        String email,
        String relationship,
        OffsetDateTime createdAt) {

    public static EmergencyContactDto from(EmergencyContact contact) {
        return new EmergencyContactDto(
                contact.getId(),
                contact.getName(),
                contact.getPhone(),
                contact.getEmail(),
                contact.getRelationship(),
                contact.getCreatedAt());
    }
}
