package com.fleetdocs.common.validation;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.fleetdocs.common.api.BusinessException;
import org.junit.jupiter.api.Test;

class IndianContactValidatorTest {

    @Test
    void normalizesTenDigitPhoneWithPlus91() {
        assertThat(IndianContactValidator.normalizePhone("9823011223")).isEqualTo("+919823011223");
        assertThat(IndianContactValidator.normalizePhone("+91 98230-11223")).isEqualTo("+919823011223");
        assertThat(IndianContactValidator.formatPhoneDisplay("+919823011223")).isEqualTo("+91 98230 11223");
    }

    @Test
    void rejectsInvalidPhoneNumbers() {
        assertThatThrownBy(() -> IndianContactValidator.normalizePhone("98230"))
                .isInstanceOf(BusinessException.class);
        assertThatThrownBy(() -> IndianContactValidator.normalizePhone("98230112234"))
                .isInstanceOf(BusinessException.class);
    }

    @Test
    void validatesAndNormalizesGstNumber() {
        assertThat(IndianContactValidator.normalizeAndValidateGst("27aabcs1234a1z5"))
                .isEqualTo("27AABCS1234A1Z5");
        assertThatThrownBy(() -> IndianContactValidator.normalizeAndValidateGst("27AABCS1234"))
                .isInstanceOf(BusinessException.class)
                .hasMessageContaining("15-character GSTIN");
    }
}
