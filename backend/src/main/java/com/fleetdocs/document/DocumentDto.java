package com.fleetdocs.document;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record DocumentDto(
        UUID id,
        OwnerCategory section,
        UUID ownerId,
        String ownerLabel,
        UUID documentTypeId,
        String documentTypeName,
        String label,
        boolean noExpiry,
        DocumentStatus status,
        Long daysLeft,
        boolean pastExpiryWarning,
        DocumentVersionDto currentVersion,
        List<DocumentVersionDto> versions,
        Instant createdAt,
        Instant updatedAt) {}
