package com.fleetdocs.settings;

import java.time.Instant;
import java.util.UUID;

public record AuditLogDto(
        UUID id,
        UUID actorUserId,
        String actorName,
        String action,
        String entityType,
        UUID entityId,
        String beforeJson,
        String afterJson,
        Instant createdAt) {}
