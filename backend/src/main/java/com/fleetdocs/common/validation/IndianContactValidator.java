package com.fleetdocs.common.validation;

import com.fleetdocs.common.api.BusinessException;
import com.fleetdocs.common.api.FieldErrorItem;
import java.util.List;
import java.util.Locale;
import java.util.regex.Pattern;
import org.springframework.http.HttpStatus;

public final class IndianContactValidator {

    private static final Pattern TEN_DIGITS = Pattern.compile("^\\d{10}$");
    private static final Pattern GSTIN_PATTERN =
            Pattern.compile("^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$");

    private IndianContactValidator() {}

    public static String normalizePhone(String rawPhone) {
        if (rawPhone == null || rawPhone.isBlank()) {
            throw new BusinessException(
                    HttpStatus.BAD_REQUEST,
                    "VALIDATION_ERROR",
                    "Phone number is required",
                    List.of(new FieldErrorItem("phone", "Phone number must be 10 digits")));
        }
        String digits = rawPhone.replaceAll("[\\s-]+", "");
        if (digits.startsWith("+91")) {
            digits = digits.substring(3);
        } else if (digits.startsWith("91") && digits.length() == 12) {
            digits = digits.substring(2);
        }
        if (!TEN_DIGITS.matcher(digits).matches()) {
            throw new BusinessException(
                    HttpStatus.BAD_REQUEST,
                    "VALIDATION_ERROR",
                    "Phone number must be exactly 10 digits",
                    List.of(new FieldErrorItem("phone", "Phone number must be exactly 10 digits")));
        }
        return "+91" + digits;
    }

    public static String normalizeOptionalPhone(String rawPhone) {
        if (rawPhone == null || rawPhone.isBlank()) {
            return null;
        }
        return normalizePhone(rawPhone);
    }

    public static String formatPhoneDisplay(String normalizedPhone) {
        if (normalizedPhone == null || normalizedPhone.isBlank()) {
            return "";
        }
        String digits = normalizedPhone.replaceAll("[^0-9]", "");
        if (digits.startsWith("91") && digits.length() == 12) {
            digits = digits.substring(2);
        }
        if (digits.length() == 10) {
            return "+91 " + digits.substring(0, 5) + " " + digits.substring(5);
        }
        return normalizedPhone;
    }

    public static String normalizeAndValidateGst(String rawGst) {
        if (rawGst == null || rawGst.isBlank()) {
            throw new BusinessException(
                    HttpStatus.BAD_REQUEST,
                    "VALIDATION_ERROR",
                    "GST number is required",
                    List.of(new FieldErrorItem("gstNumber", "GST number must be 15 characters")));
        }
        String gst = rawGst.trim().toUpperCase(Locale.ROOT);
        if (!GSTIN_PATTERN.matcher(gst).matches()) {
            throw new BusinessException(
                    HttpStatus.BAD_REQUEST,
                    "VALIDATION_ERROR",
                    "Invalid 15-character GSTIN format",
                    List.of(
                            new FieldErrorItem(
                                    "gstNumber", "Enter a valid 15-character GSTIN (e.g. 27AABCS1234A1Z5)")));
        }
        return gst;
    }
}
