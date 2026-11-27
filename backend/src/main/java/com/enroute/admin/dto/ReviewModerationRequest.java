package com.enroute.admin.dto;

import com.enroute.common.domain.Enums.ModerationStatus;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** Admin moderation decision for a flagged review. */
public record ReviewModerationRequest(
        @NotNull ModerationStatus decision,
        @Size(max = 500) String note) {
}
