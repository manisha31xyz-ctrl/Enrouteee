package com.enroute.safety.dto;

import java.util.UUID;

/** Per-recipient delivery status shown back to the user who triggered an SOS. */
public record RecipientStatus(
        UUID contactId,
        String name,
        String channel,
        String status) {
}
