package com.fleetdocs.vehicle;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.fleetdocs.common.api.BusinessException;
import java.math.BigDecimal;
import org.junit.jupiter.api.Test;

class CapacityConverterTest {

    @Test
    void convertsKgToTonsAndValidatesBounds() {
        assertThat(CapacityConverter.toTons("Truck", new BigDecimal("9500"), CapacityConverter.CapacityUnit.KG))
                .isEqualByComparingTo("9.5");
        assertThat(CapacityConverter.toTons("Tanker", new BigDecimal("16.0"), CapacityConverter.CapacityUnit.TONS))
                .isEqualByComparingTo("16.0");
    }

    @Test
    void requiresCapacityForTruckTankerMiniTruckTrailer() {
        assertThatThrownBy(() -> CapacityConverter.toTons("Truck", null, CapacityConverter.CapacityUnit.TONS))
                .isInstanceOf(BusinessException.class)
                .hasMessageContaining("Capacity is required");
        assertThatThrownBy(() -> CapacityConverter.toTons("Mini truck", null, CapacityConverter.CapacityUnit.TONS))
                .isInstanceOf(BusinessException.class);
        assertThat(CapacityConverter.toTons("Tempo", null, CapacityConverter.CapacityUnit.TONS)).isNull();
    }

    @Test
    void rejectsOutOfRangeCapacity() {
        assertThatThrownBy(() -> CapacityConverter.toTons("Truck", new BigDecimal("50"), CapacityConverter.CapacityUnit.KG))
                .isInstanceOf(BusinessException.class)
                .hasMessageContaining("0.1 and 100.0");
        assertThatThrownBy(() -> CapacityConverter.toTons("Trailer", new BigDecimal("100.5"), CapacityConverter.CapacityUnit.TONS))
                .isInstanceOf(BusinessException.class);
    }
}
