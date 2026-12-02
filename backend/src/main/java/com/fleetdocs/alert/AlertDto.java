package com.fleetdocs.alert;

import com.fleetdocs.document.OwnerCategory;
import java.time.Instant;
import java.util.UUID;

public record AlertDto(
        UUID id,
        UUID documentId,
        OwnerCategory section,
        UUID ownerId,
        String recordLabel,
        String documentName,
        String triggerType,
        String channel,
        String status,
        String recipientName,
        String recipientEmail,
        Instant scheduledFor,
        Instant sentAt,
        int retryCount,
        String errorMessage,
        Instant createdAt) {}
