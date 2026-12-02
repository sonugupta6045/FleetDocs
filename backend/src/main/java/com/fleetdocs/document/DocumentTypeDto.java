package com.fleetdocs.document;

import java.util.Arrays;
import java.util.List;
import java.util.UUID;

public record DocumentTypeDto(
        UUID id,
        String name,
        OwnerCategory ownerCategory,
        boolean noExpiry,
        boolean isMandatory,
        List<Integer> reminderDays,
        boolean isActive,
        boolean isSystem,
        long usageCount) {

    public static DocumentTypeDto from(DocumentType dt) {
        return from(dt, 0L);
    }

    public static DocumentTypeDto from(DocumentType dt, long usageCount) {
        return new DocumentTypeDto(
                dt.getId(),
                dt.getName(),
                dt.getOwnerCategory(),
                dt.isNoExpiry(),
                dt.isMandatory(),
                dt.getReminderDays() == null ? List.of() : Arrays.asList(dt.getReminderDays()),
                dt.isActive(),
                dt.isSystem(),
                usageCount);
    }
}
