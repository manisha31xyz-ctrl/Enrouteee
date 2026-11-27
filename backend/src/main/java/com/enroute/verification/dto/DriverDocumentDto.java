package com.enroute.verification.dto;

import com.enroute.verification.DriverDocument;

import java.time.OffsetDateTime;
import java.util.UUID;

/**
 * Wire representation of an uploaded driver document. The private {@code storageKey}
 * is intentionally never exposed — only metadata is returned.
 */
public record DriverDocumentDto(
        UUID id,
        String docType,
        String contentType,
        OffsetDateTime createdAt) {

    public static DriverDocumentDto from(DriverDocument document) {
        return new DriverDocumentDto(
                document.getId(),
                document.getDocType(),
                document.getContentType(),
                document.getCreatedAt());
    }
}
