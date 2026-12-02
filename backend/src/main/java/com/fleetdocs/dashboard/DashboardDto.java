package com.fleetdocs.dashboard;

import com.fleetdocs.document.DocumentStatus;
import com.fleetdocs.document.OwnerCategory;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public record DashboardDto(
        long expiredCount,
        long expiringCount,
        long missingCount,
        long validCount,
        long totalCount,
        List<AttentionItem> needsAttention) {

    public record AttentionItem(
            UUID documentId,
            OwnerCategory section,
            UUID ownerId,
            String ownerLabel,
            String ownerSubLabel,
            UUID documentTypeId,
            String documentTypeName,
            DocumentStatus status,
            Long daysLeft,
            LocalDate expiryDate) {}
}
