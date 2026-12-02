package com.fleetdocs.alert;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import org.junit.jupiter.api.Test;

class QuietHoursTest {

    private static final ZoneId IST = ZoneId.of("Asia/Kolkata");

    @Test
    void enforcesEightAmToEightPmIstWindow() {
        LocalDate date = LocalDate.of(2026, 12, 1);

        Instant at0759 = date.atTime(LocalTime.of(7, 59)).atZone(IST).toInstant();
        Instant at0800 = date.atTime(LocalTime.of(8, 0)).atZone(IST).toInstant();
        Instant at1959 = date.atTime(LocalTime.of(19, 59)).atZone(IST).toInstant();
        Instant at2000 = date.atTime(LocalTime.of(20, 0)).atZone(IST).toInstant();

        assertThat(QuietHours.isAllowed(at0759, IST)).isFalse();
        assertThat(QuietHours.isAllowed(at0800, IST)).isTrue();
        assertThat(QuietHours.isAllowed(at1959, IST)).isTrue();
        assertThat(QuietHours.isAllowed(at2000, IST)).isFalse();

        assertThat(QuietHours.nextAllowedWindow(at0759, IST))
                .isEqualTo(date.atTime(LocalTime.of(8, 0)).atZone(IST).toInstant());
        assertThat(QuietHours.nextAllowedWindow(at2000, IST))
                .isEqualTo(date.plusDays(1).atTime(LocalTime.of(8, 0)).atZone(IST).toInstant());
    }
}
