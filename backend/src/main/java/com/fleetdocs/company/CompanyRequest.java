package com.fleetdocs.company;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

public record CompanyRequest(
        @NotBlank(message = "Company name is required") String name,
        @NotBlank(message = "GST number is required") String gstNumber,
        String contactName,
        String phone,
        @Email(message = "Enter a valid email address") String email,
        String address,
        Boolean isActive) {}
