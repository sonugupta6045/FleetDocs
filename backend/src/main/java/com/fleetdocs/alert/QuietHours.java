package com.fleetdocs.alert;

import java.time.Instant;
import java.time.LocalTime;
import java.time.ZoneId;
import java.time.ZonedDateTime;

public final class QuietHours {

    public static final ZoneId IST = ZoneId.of("Asia/Kolkata");
    public static final LocalTime START = LocalTime.of(8, 0);
    public static final LocalTime END = LocalTime.of(20, 0);

    private QuietHours() {}

    public static boolean isAllowed(Instant now, ZoneId zone) {
        ZoneId effectiveZone = zone == null ? IST : zone;
        LocalTime localTime = ZonedDateTime.ofInstant(now, effectiveZone).toLocalTime();
        return !localTime.isBefore(START) && localTime.isBefore(END);
    }

    public static Instant nextAllowedWindow(Instant now, ZoneId zone) {
        ZoneId effectiveZone = zone == null ? IST : zone;
        ZonedDateTime zdt = ZonedDateTime.ofInstant(now, effectiveZone);
        LocalTime time = zdt.toLocalTime();
        if (!time.isBefore(START) && time.isBefore(END)) {
            return now;
        }
        if (time.isBefore(START)) {
            return zdt.toLocalDate().atTime(START).atZone(effectiveZone).toInstant();
        }
        return zdt.toLocalDate().plusDays(1).atTime(START).atZone(effectiveZone).toInstant();
    }
}
