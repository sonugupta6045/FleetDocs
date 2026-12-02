package com.fleetdocs.company;

import com.fleetdocs.common.validation.IndianContactValidator;
import com.fleetdocs.document.OwnerDocumentSummary;
import java.time.Instant;
import java.util.UUID;

public record CompanyDto(
        UUID id,
        String name,
        String gstNumber,
        String contactName,
        String phone,
        String displayPhone,
        String email,
        String address,
        boolean isActive,
        Instant deletedAt,
        Instant createdAt,
        Instant updatedAt,
        OwnerDocumentSummary documentSummary) {

    public static CompanyDto from(Company c) {
        return from(c, null);
    }

    public static CompanyDto from(Company c, OwnerDocumentSummary documentSummary) {
        return new CompanyDto(
                c.getId(),
                c.getName(),
                c.getGstNumber(),
                c.getContactName(),
                c.getPhone(),
                IndianContactValidator.formatPhoneDisplay(c.getPhone()),
                c.getEmail(),
                c.getAddress(),
                c.isActive(),
                c.getDeletedAt(),
                c.getCreatedAt(),
                c.getUpdatedAt(),
                documentSummary);
    }
}
