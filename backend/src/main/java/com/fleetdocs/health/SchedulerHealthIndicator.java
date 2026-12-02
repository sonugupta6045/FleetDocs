package com.fleetdocs.health;

import com.fleetdocs.alert.SchedulerRun;
import com.fleetdocs.alert.SchedulerRunRepository;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Optional;
import org.springframework.boot.actuate.health.Health;
import org.springframework.boot.actuate.health.HealthIndicator;
import org.springframework.stereotype.Component;

@Component("scheduler")
public class SchedulerHealthIndicator implements HealthIndicator {

    private final SchedulerRunRepository schedulerRunRepository;
    private final Clock clock;

    public SchedulerHealthIndicator(SchedulerRunRepository schedulerRunRepository, Clock clock) {
        this.schedulerRunRepository = schedulerRunRepository;
        this.clock = clock;
    }

    @Override
    public Health health() {
        Optional<SchedulerRun> lastRunOpt = schedulerRunRepository.findFirstByOrderByStartedAtDesc();
        if (lastRunOpt.isEmpty()) {
            return Health.up()
                    .withDetail("scheduler", "no runs recorded yet")
                    .build();
        }
        SchedulerRun lastRun = lastRunOpt.get();
        Instant twoHoursAgo = clock.instant().minus(Duration.ofHours(2));
        if ("FAILED".equals(lastRun.getStatus()) || lastRun.getStartedAt().isBefore(twoHoursAgo)) {
            return Health.down()
                    .withDetail("lastRunAt", lastRun.getStartedAt().toString())
                    .withDetail("status", lastRun.getStatus())
                    .build();
        }
        return Health.up()
                .withDetail("lastRunAt", lastRun.getStartedAt().toString())
                .withDetail("status", lastRun.getStatus())
                .build();
    }
}
