package com.fleetdocs.vehicle;

import com.fleetdocs.document.OwnerDocumentSummary;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

public record VehicleDto(
        UUID id,
        String vehicleNumber,
        String displayNumber,
        String vehicleType,
        BigDecimal capacityTons,
        String makeModel,
        Integer year,
        boolean isActive,
        Instant deletedAt,
        Instant createdAt,
        Instant updatedAt,
        OwnerDocumentSummary documentSummary) {

    public static VehicleDto from(Vehicle v) {
        return from(v, null);
    }

    public static VehicleDto from(Vehicle v, OwnerDocumentSummary documentSummary) {
        return new VehicleDto(
                v.getId(),
                v.getVehicleNumber(),
                VehicleNumberUtils.formatDisplay(v.getVehicleNumber()),
                v.getVehicleType(),
                v.getCapacityTons(),
                v.getMakeModel(),
                v.getYear(),
                v.isActive(),
                v.getDeletedAt(),
                v.getCreatedAt(),
                v.getUpdatedAt(),
                documentSummary);
    }
}
