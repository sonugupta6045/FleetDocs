package com.fleetdocs.vehicle;

import jakarta.validation.constraints.NotBlank;
import java.math.BigDecimal;

public record VehicleRequest(
        @NotBlank(message = "Vehicle number is required") String vehicleNumber,
        @NotBlank(message = "Vehicle type is required") String vehicleType,
        BigDecimal capacity,
        CapacityConverter.CapacityUnit capacityUnit,
        String makeModel,
        Integer year,
        Boolean isActive) {}
