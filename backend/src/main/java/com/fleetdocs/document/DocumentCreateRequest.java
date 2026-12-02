package com.fleetdocs.document;

import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;
import java.util.UUID;

public record DocumentCreateRequest(
        @NotNull(message = "Section is required") OwnerCategory section,
        @NotNull(message = "Owner ID is required") UUID ownerId,
        @NotNull(message = "Document type is required") UUID documentTypeId,
        String label,
        String docNumber,
        LocalDate issueDate,
        LocalDate expiryDate,
        Boolean noExpiry,
        String notes,
        Boolean allowDuplicate) {}
