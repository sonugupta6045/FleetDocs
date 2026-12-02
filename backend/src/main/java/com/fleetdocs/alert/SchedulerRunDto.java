package com.fleetdocs.alert;

import java.time.Instant;
import java.util.UUID;

public record SchedulerRunDto(
        UUID id,
        String jobName,
        Instant startedAt,
        Instant finishedAt,
        String status,
        int alertsCreated,
        int emailsSent,
        String errorMessage) {

    public static SchedulerRunDto from(SchedulerRun run) {
        return new SchedulerRunDto(
                run.getId(),
                run.getJobName(),
                run.getStartedAt(),
                run.getFinishedAt(),
                run.getStatus(),
                run.getAlertsCreated(),
                run.getEmailsSent(),
                run.getErrorMessage());
    }
}
