package com.enroute.admin.dto;

import jakarta.validation.constraints.Size;

/** Admin-initiated ride cancellation with an auditable reason. */
public record RideCancelRequest(@Size(max = 500) String reason) {
}
