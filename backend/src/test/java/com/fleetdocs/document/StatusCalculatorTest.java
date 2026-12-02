package com.fleetdocs.document;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import org.junit.jupiter.api.Test;

class StatusCalculatorTest {

    private static final ZoneId IST = ZoneId.of("Asia/Kolkata");

    @Test
    void handlesMissingAndNoExpiryAndMissingDate() {
        Instant now = Instant.parse("2026-12-01T08:00:00Z");

        assertThat(StatusCalculator.calculate(null, false, false, now, IST).status())
                .isEqualTo(DocumentStatus.MISSING);
        assertThat(StatusCalculator.calculate(LocalDate.of(2020, 1, 1), true, true, now, IST).status())
                .isEqualTo(DocumentStatus.VALID);
        assertThat(StatusCalculator.calculate(null, false, true, now, IST).status())
                .isEqualTo(DocumentStatus.MISSING_DATE);
    }

    @Test
    void handlesDayBeforeOnDayAfterAndThirtyDaysBoundary() {
        LocalDate expiry = LocalDate.of(2026, 12, 15);

        // Day before expiry (14 Dec 2026 10:00 IST = 04:30 UTC)
        Instant dayBefore = Instant.parse("2026-12-14T04:30:00Z");
        StatusCalculator.StatusResult resBefore =
                StatusCalculator.calculate(expiry, false, true, dayBefore, IST);
        assertThat(resBefore.status()).isEqualTo(DocumentStatus.EXPIRING);
        assertThat(resBefore.daysLeft()).isEqualTo(1L);

        // Expiry day at 23:59:59 IST (= 18:29:59 UTC) -> still valid/expiring (0 days left)
        Instant endOfExpiryDayIst = Instant.parse("2026-12-15T18:29:59Z");
        StatusCalculator.StatusResult resOnDay =
                StatusCalculator.calculate(expiry, false, true, endOfExpiryDayIst, IST);
        assertThat(resOnDay.status()).isEqualTo(DocumentStatus.EXPIRING);
        assertThat(resOnDay.daysLeft()).isEqualTo(0L);

        // Exactly 00:00:00 IST next day (16 Dec 00:00 IST = 15 Dec 18:30:00 UTC) -> EXPIRED
        Instant midnightIst = Instant.parse("2026-12-15T18:30:00Z");
        StatusCalculator.StatusResult resAfterMidnight =
                StatusCalculator.calculate(expiry, false, true, midnightIst, IST);
        assertThat(resAfterMidnight.status()).isEqualTo(DocumentStatus.EXPIRED);
        assertThat(resAfterMidnight.daysLeft()).isEqualTo(-1L);

        // Day after expiry
        Instant dayAfter = Instant.parse("2026-12-16T06:00:00Z");
        assertThat(StatusCalculator.calculate(expiry, false, true, dayAfter, IST).status())
                .isEqualTo(DocumentStatus.EXPIRED);

        // 30 days exactly -> EXPIRING; 31 days -> VALID
        Instant thirtyDaysBefore = Instant.parse("2026-11-15T06:00:00Z");
        assertThat(StatusCalculator.calculate(expiry, false, true, thirtyDaysBefore, IST).status())
                .isEqualTo(DocumentStatus.EXPIRING);

        Instant thirtyOneDaysBefore = Instant.parse("2026-11-14T06:00:00Z");
        assertThat(StatusCalculator.calculate(expiry, false, true, thirtyOneDaysBefore, IST).status())
                .isEqualTo(DocumentStatus.VALID);
    }

    @Test
    void distinguishesIstMidnightFromUtcMidnight() {
        // 2026-12-15 18:30:00Z is 2026-12-16 00:00:00 in IST, still 2026-12-15 18:30 in UTC
        LocalDate expiry = LocalDate.of(2026, 12, 15);
        Instant instant = Instant.parse("2026-12-15T18:30:00Z");

        assertThat(StatusCalculator.calculate(expiry, false, true, instant, IST).status())
                .isEqualTo(DocumentStatus.EXPIRED);
        assertThat(StatusCalculator.calculate(expiry, false, true, instant, ZoneId.of("UTC")).status())
                .isEqualTo(DocumentStatus.EXPIRING);
    }
}
