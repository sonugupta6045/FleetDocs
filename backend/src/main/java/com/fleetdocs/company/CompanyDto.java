package com.fleetdocs.company;

import com.fleetdocs.common.validation.IndianContactValidator;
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
        Instant updatedAt) {

    public static CompanyDto from(Company c) {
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
                c.getUpdatedAt());
    }
}
