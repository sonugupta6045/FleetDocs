package com.fleetdocs.document;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.fleetdocs.common.api.BusinessException;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import org.junit.jupiter.api.Test;

class DocumentStatusCalculatorTest {

    private final Clock fixedClock =
            Clock.fixed(Instant.parse("2026-12-01T08:00:00Z"), ZoneId.of("Asia/Kolkata"));
    private final DocumentStatusCalculator calculator = new DocumentStatusCalculator(fixedClock);

    @Test
    void rejectsExpiryBeforeIssueDate() {
        assertThatThrownBy(
                        () ->
                                calculator.validateDateRange(
                                        LocalDate.of(2026, 12, 10), LocalDate.of(2026, 12, 1)))
                .isInstanceOf(BusinessException.class)
                .satisfies(
                        ex ->
                                assertThat(((BusinessException) ex).getCode())
                                        .isEqualTo("DATE_RANGE_INVALID"));
    }

    @Test
    void computesStatusesAccordingToBusinessRules() {
        assertThat(calculator.compute(true, LocalDate.of(2025, 1, 1)).status())
                .isEqualTo(DocumentStatus.VALID);
        assertThat(calculator.compute(false, null).status())
                .isEqualTo(DocumentStatus.MISSING_DATE);
        assertThat(calculator.compute(false, LocalDate.of(2026, 11, 30)).status())
                .isEqualTo(DocumentStatus.EXPIRED);
        assertThat(calculator.compute(false, LocalDate.of(2026, 12, 15)).status())
                .isEqualTo(DocumentStatus.EXPIRING);
        assertThat(calculator.compute(false, LocalDate.of(2027, 3, 15)).status())
                .isEqualTo(DocumentStatus.VALID);
        assertThat(calculator.isPastExpiry(LocalDate.of(2026, 11, 30), false)).isTrue();
    }
}
