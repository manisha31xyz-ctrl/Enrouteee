package com.enroute.admin.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** Admin request to suspend a driver's verification status. */
public record SuspendDriverRequest(
        @NotBlank @Size(max = 500) String reason) {
}
