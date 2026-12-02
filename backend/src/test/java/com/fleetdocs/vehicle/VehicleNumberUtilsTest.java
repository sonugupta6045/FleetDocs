package com.fleetdocs.vehicle;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class VehicleNumberUtilsTest {

    @Test
    void normalizesLowercaseSpacesAndHyphens() {
        assertThat(VehicleNumberUtils.normalize("mh12ab1234")).isEqualTo("MH12AB1234");
        assertThat(VehicleNumberUtils.normalize("MH 12 AB 1234")).isEqualTo("MH12AB1234");
        assertThat(VehicleNumberUtils.normalize("MH-12-AB-1234")).isEqualTo("MH12AB1234");
        assertThat(VehicleNumberUtils.normalize("  mh 14 - cd 5678 ")).isEqualTo("MH14CD5678");
    }

    @Test
    void formatsNormalizedNumberForDisplay() {
        assertThat(VehicleNumberUtils.formatDisplay("MH12AB1234")).isEqualTo("MH 12 AB 1234");
        assertThat(VehicleNumberUtils.formatDisplay("KA01E9012")).isEqualTo("KA 01 E 9012");
    }
}
