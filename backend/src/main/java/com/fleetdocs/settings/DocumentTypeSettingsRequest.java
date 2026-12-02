package com.fleetdocs.settings;

import com.fleetdocs.document.OwnerCategory;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.util.List;

public record DocumentTypeSettingsRequest(
        @NotBlank(message = "Name is required") String name,
        @NotNull(message = "Section is required") OwnerCategory ownerCategory,
        Boolean noExpiry,
        Boolean isMandatory,
        List<Integer> reminderDays,
        Boolean isActive) {}
