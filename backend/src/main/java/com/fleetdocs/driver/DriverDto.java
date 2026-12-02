package com.fleetdocs.driver;

import com.fleetdocs.common.validation.IndianContactValidator;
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
        Instant updatedAt) {

    public static DriverDto from(Driver d) {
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
                d.getUpdatedAt());
    }
}
