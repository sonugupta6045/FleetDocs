package com.fleetdocs.document;

import java.time.LocalDate;

public record DocumentRenewalRequest(
        String docNumber,
        LocalDate issueDate,
        LocalDate expiryDate,
        Boolean noExpiry,
        String notes,
        Boolean allowDuplicate) {}
