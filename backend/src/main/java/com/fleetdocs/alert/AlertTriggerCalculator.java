package com.fleetdocs.alert;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Optional;

public final class AlertTriggerCalculator {

    private AlertTriggerCalculator() {}

    public static Optional<String> evaluateTrigger(
            LocalDate expiryDate,
            boolean noExpiry,
            List<Integer> reminderDays,
            LocalDate todayIst) {
        if (noExpiry || expiryDate == null || todayIst == null) {
            return Optional.empty();
        }
        long daysLeft = ChronoUnit.DAYS.between(todayIst, expiryDate);

        if (daysLeft == 0) {
            return Optional.of("DUE");
        }
        if (daysLeft > 0) {
            if (reminderDays != null && reminderDays.contains((int) daysLeft)) {
                return Optional.of("D" + daysLeft);
            }
            return Optional.empty();
        }

        long daysOverdue = Math.abs(daysLeft);
        if (daysOverdue % 3 == 0) {
            return Optional.of("OVERDUE_" + daysOverdue);
        }
        return Optional.empty();
    }
}
