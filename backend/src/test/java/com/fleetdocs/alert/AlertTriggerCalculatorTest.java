package com.fleetdocs.alert;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.LocalDate;
import java.util.List;
import org.junit.jupiter.api.Test;

class AlertTriggerCalculatorTest {

    private static final List<Integer> DEFAULT_REMINDERS = List.of(30, 15, 7, 1);

    @Test
    void evaluatesOffsetsDueAndOverdueEveryThreeDays() {
        LocalDate today = LocalDate.of(2026, 12, 1);

        assertThat(AlertTriggerCalculator.evaluateTrigger(today.plusDays(30), false, DEFAULT_REMINDERS, today))
                .contains("D30");
        assertThat(AlertTriggerCalculator.evaluateTrigger(today.plusDays(15), false, DEFAULT_REMINDERS, today))
                .contains("D15");
        assertThat(AlertTriggerCalculator.evaluateTrigger(today.plusDays(7), false, DEFAULT_REMINDERS, today))
                .contains("D7");
        assertThat(AlertTriggerCalculator.evaluateTrigger(today.plusDays(1), false, DEFAULT_REMINDERS, today))
                .contains("D1");
        assertThat(AlertTriggerCalculator.evaluateTrigger(today.plusDays(10), false, DEFAULT_REMINDERS, today))
                .isEmpty();

        assertThat(AlertTriggerCalculator.evaluateTrigger(today, false, DEFAULT_REMINDERS, today))
                .contains("DUE");

        assertThat(AlertTriggerCalculator.evaluateTrigger(today.minusDays(1), false, DEFAULT_REMINDERS, today))
                .isEmpty();
        assertThat(AlertTriggerCalculator.evaluateTrigger(today.minusDays(3), false, DEFAULT_REMINDERS, today))
                .contains("OVERDUE_3");
        assertThat(AlertTriggerCalculator.evaluateTrigger(today.minusDays(6), false, DEFAULT_REMINDERS, today))
                .contains("OVERDUE_6");
    }

    @Test
    void skipsNoExpiryAndMissingDate() {
        LocalDate today = LocalDate.of(2026, 12, 1);

        assertThat(AlertTriggerCalculator.evaluateTrigger(today, true, DEFAULT_REMINDERS, today))
                .isEmpty();
        assertThat(AlertTriggerCalculator.evaluateTrigger(null, false, DEFAULT_REMINDERS, today))
                .isEmpty();
    }
}
