package com.fleetdocs.document;

import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

public record DocumentVersionDto(
        UUID id,
        int versionNumber,
        String docNumber,
        LocalDate issueDate,
        LocalDate expiryDate,
        boolean hasFile,
        String fileName,
        String contentType,
        Long fileSizeBytes,
        String sha256Hash,
        boolean isCurrent,
        String notes,
        UUID createdBy,
        String uploadedByName,
        Instant createdAt,
        Instant supersededAt,
        Integer renewalGapDays,
        DocumentStatus statusAtTime) {

    public static DocumentVersionDto from(DocumentVersion v) {
        return from(v, null, null);
    }

    public static DocumentVersionDto from(
            DocumentVersion v, String uploadedByName, DocumentStatus statusAtTime) {
        return new DocumentVersionDto(
                v.getId(),
                v.getVersionNumber(),
                v.getDocNumber(),
                v.getIssueDate(),
                v.getExpiryDate(),
                v.getFileKey() != null && !v.getFileKey().isBlank(),
                v.getFileName(),
                v.getContentType(),
                v.getFileSizeBytes(),
                v.getSha256Hash(),
                v.isCurrent(),
                v.getNotes(),
                v.getCreatedBy(),
                uploadedByName,
                v.getCreatedAt(),
                v.getSupersededAt(),
                v.getRenewalGapDays(),
                statusAtTime);
    }
}
