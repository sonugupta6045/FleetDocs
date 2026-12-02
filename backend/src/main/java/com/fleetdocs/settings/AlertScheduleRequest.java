package com.fleetdocs.settings;

import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Pattern;
import java.util.List;

public record AlertScheduleRequest(
        @NotEmpty(message = "Select at least one reminder offset") List<Integer> defaultReminderDays,
        @Pattern(regexp = "^([01]\\d|2[0-3]):[0-5]\\d$", message = "Time must be HH:mm")
                String dailySummaryTime,
        Boolean quietHoursEnabled,
        @Pattern(regexp = "^([01]\\d|2[0-3]):[0-5]\\d$", message = "Start time must be HH:mm")
                String quietHoursStart,
        @Pattern(regexp = "^([01]\\d|2[0-3]):[0-5]\\d$", message = "End time must be HH:mm")
                String quietHoursEnd) {}
