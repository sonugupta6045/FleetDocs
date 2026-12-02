package com.fleetdocs.dashboard;

import java.time.Instant;
import java.util.UUID;

public record ActivityItemDto(
        UUID id,
        String actorName,
        String action,
        String entityType,
        UUID entityId,
        String summary,
        Instant createdAt) {}
