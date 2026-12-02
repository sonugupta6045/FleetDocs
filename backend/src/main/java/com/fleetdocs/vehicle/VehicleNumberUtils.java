package com.fleetdocs.vehicle;

import java.util.Locale;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

public final class VehicleNumberUtils {

    private static final Pattern INDIAN_REG_PATTERN =
            Pattern.compile("^([A-Z]{2})(\\d{2})([A-Z]{1,3})(\\d{4})$");

    private VehicleNumberUtils() {}

    public static String normalize(String input) {
        if (input == null) {
            return "";
        }
        return input.replaceAll("[\\s-]+", "").trim().toUpperCase(Locale.ROOT);
    }

    public static String formatDisplay(String normalized) {
        if (normalized == null || normalized.isBlank()) {
            return "";
        }
        String clean = normalize(normalized);
        Matcher matcher = INDIAN_REG_PATTERN.matcher(clean);
        if (matcher.matches()) {
            return matcher.group(1)
                    + " "
                    + matcher.group(2)
                    + " "
                    + matcher.group(3)
                    + " "
                    + matcher.group(4);
        }
        return clean;
    }
}
