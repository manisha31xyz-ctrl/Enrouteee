package com.enroute.admin.dto;

import com.enroute.common.domain.Enums.CompensationStatus;
import jakarta.validation.constraints.NotNull;

/** Admin update of a recorded compensation row's status. No money is transferred automatically. */
public record CompensationStatusRequest(@NotNull CompensationStatus status) {
}
