package com.fleetdocs.driver;

import jakarta.validation.constraints.NotBlank;

public record DriverRequest(
        @NotBlank(message = "Driver name is required") String fullName,
        @NotBlank(message = "Phone number is required") String phone,
        String licenseNumber,
        String address,
        Boolean isActive) {}
