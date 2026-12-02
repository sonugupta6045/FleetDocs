package com.fleetdocs.vehicle;

import com.fleetdocs.common.api.BusinessException;
import com.fleetdocs.common.api.FieldErrorItem;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import java.util.Set;
import org.springframework.http.HttpStatus;

public final class CapacityConverter {

    private static final BigDecimal MIN_TONS = new BigDecimal("0.1");
    private static final BigDecimal MAX_TONS = new BigDecimal("100.0");
    private static final BigDecimal KG_PER_TON = new BigDecimal("1000");
    private static final Set<String> CAPACITY_REQUIRED_TYPES =
            Set.of("truck", "tanker", "mini truck", "trailer");

    public enum CapacityUnit {
        TONS,
        KG
    }

    private CapacityConverter() {}

    public static BigDecimal toTons(
            String vehicleType, BigDecimal value, CapacityUnit unit) {
        boolean required =
                vehicleType != null
                        && CAPACITY_REQUIRED_TYPES.contains(vehicleType.trim().toLowerCase());

        if (value == null) {
            if (required) {
                throw new BusinessException(
                        HttpStatus.BAD_REQUEST,
                        "VALIDATION_ERROR",
                        "Capacity is required for " + vehicleType,
                        List.of(new FieldErrorItem("capacity", "Capacity is required for " + vehicleType)));
            }
            return null;
        }

        CapacityUnit effectiveUnit = unit == null ? CapacityUnit.TONS : unit;
        BigDecimal exactTons = effectiveUnit == CapacityUnit.KG
                ? value.divide(KG_PER_TON, 4, RoundingMode.HALF_UP)
                : value;

        if (exactTons.compareTo(MIN_TONS) < 0 || exactTons.compareTo(MAX_TONS) > 0) {
            throw new BusinessException(
                    HttpStatus.BAD_REQUEST,
                    "VALIDATION_ERROR",
                    "Capacity must be between 0.1 and 100.0 tons",
                    List.of(
                            new FieldErrorItem(
                                    "capacity", "Capacity must be between 0.1 and 100.0 tons")));
        }

        return exactTons.setScale(1, RoundingMode.HALF_UP);
    }
}
