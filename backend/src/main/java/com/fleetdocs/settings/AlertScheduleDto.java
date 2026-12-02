package com.fleetdocs.settings;

import java.time.Instant;
import java.util.Arrays;
import java.util.List;

public record AlertScheduleDto(
        List<Integer> defaultReminderDays,
        String dailySummaryTime,
        boolean quietHoursEnabled,
        String quietHoursStart,
        String quietHoursEnd,
        Instant updatedAt) {

    public static AlertScheduleDto from(AppSettings s) {
        return new AlertScheduleDto(
                s.getDefaultReminderDays() == null ? List.of() : Arrays.asList(s.getDefaultReminderDays()),
                s.getDailySummaryTime(),
                s.isQuietHoursEnabled(),
                s.getQuietHoursStart(),
                s.getQuietHoursEnd(),
                s.getUpdatedAt());
    }
}
