package com.fleetdocs.driver;

import com.fleetdocs.common.validation.IndianContactValidator;
import com.fleetdocs.document.OwnerDocumentSummary;
import java.time.Instant;
import java.util.UUID;

public record DriverDto(
        UUID id,
        String fullName,
        String phone,
        String displayPhone,
        String licenseNumber,
        String address,
        boolean isActive,
        Instant deletedAt,
        Instant createdAt,
        Instant updatedAt,
        OwnerDocumentSummary documentSummary) {

    public static DriverDto from(Driver d) {
        return from(d, null);
    }

    public static DriverDto from(Driver d, OwnerDocumentSummary documentSummary) {
        return new DriverDto(
                d.getId(),
                d.getFullName(),
                d.getPhone(),
                IndianContactValidator.formatPhoneDisplay(d.getPhone()),
                d.getLicenseNumber(),
                d.getAddress(),
                d.isActive(),
                d.getDeletedAt(),
                d.getCreatedAt(),
                d.getUpdatedAt(),
                documentSummary);
    }
}
