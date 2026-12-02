package com.fleetdocs.document;

import com.fleetdocs.common.api.BusinessException;
import com.fleetdocs.common.api.FieldErrorItem;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

@Component
public class DocumentStatusCalculator {

    public static final ZoneId BUSINESS_ZONE = StatusCalculator.IST;

    private final Clock clock;

    public DocumentStatusCalculator(Clock clock) {
        this.clock = clock;
    }

    public void validateDateRange(LocalDate issueDate, LocalDate expiryDate) {
        if (issueDate != null && expiryDate != null && expiryDate.isBefore(issueDate)) {
            throw new BusinessException(
                    HttpStatus.BAD_REQUEST,
                    "DATE_RANGE_INVALID",
                    "Expiry date cannot be earlier than issue date",
                    List.of(
                            new FieldErrorItem(
                                    "expiryDate", "Expiry date cannot be earlier than issue date")));
        }
    }

    public boolean isPastExpiry(LocalDate expiryDate, boolean noExpiry) {
        if (noExpiry || expiryDate == null) {
            return false;
        }
        return !clock.instant().isBefore(expiryInstant(expiryDate));
    }

    public Instant expiryInstant(LocalDate expiryDate) {
        return expiryDate.plusDays(1).atStartOfDay(BUSINESS_ZONE).toInstant();
    }

    public StatusResult compute(boolean noExpiry, LocalDate expiryDate) {
        StatusCalculator.StatusResult res =
                StatusCalculator.calculate(expiryDate, noExpiry, true, clock.instant(), BUSINESS_ZONE);
        return new StatusResult(res.status(), res.daysLeft());
    }

    public record StatusResult(DocumentStatus status, Long daysLeft) {}
}
