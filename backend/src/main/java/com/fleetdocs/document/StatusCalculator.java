package com.fleetdocs.document;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;

public final class StatusCalculator {

    public static final ZoneId IST = ZoneId.of("Asia/Kolkata");

    private StatusCalculator() {}

    public static StatusResult calculate(
            LocalDate expiryDate,
            boolean noExpiry,
            boolean hasDocument,
            Instant now,
            ZoneId zone) {
        if (!hasDocument) {
            return new StatusResult(DocumentStatus.MISSING, null);
        }
        if (noExpiry) {
            return new StatusResult(DocumentStatus.VALID, null);
        }
        if (expiryDate == null) {
            return new StatusResult(DocumentStatus.MISSING_DATE, null);
        }

        ZoneId effectiveZone = zone == null ? IST : zone;
        LocalDate today = LocalDate.ofInstant(now, effectiveZone);
        long daysLeft = ChronoUnit.DAYS.between(today, expiryDate);

        if (daysLeft < 0) {
            return new StatusResult(DocumentStatus.EXPIRED, daysLeft);
        }
        if (daysLeft == 0) {
            Instant expiryInstant = expiryDate.plusDays(1).atStartOfDay(effectiveZone).toInstant();
            if (!now.isBefore(expiryInstant)) {
                return new StatusResult(DocumentStatus.EXPIRED, daysLeft);
            }
            return new StatusResult(DocumentStatus.EXPIRING, daysLeft);
        }
        if (daysLeft <= 30) {
            return new StatusResult(DocumentStatus.EXPIRING, daysLeft);
        }
        return new StatusResult(DocumentStatus.VALID, daysLeft);
    }

    public record StatusResult(DocumentStatus status, Long daysLeft) {}
}
