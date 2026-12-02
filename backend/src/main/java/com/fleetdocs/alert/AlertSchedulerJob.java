package com.fleetdocs.alert;

import java.time.Clock;
import java.util.UUID;
import net.javacrumbs.shedlock.spring.annotation.SchedulerLock;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
public class AlertSchedulerJob {

    private static final Logger log = LoggerFactory.getLogger(AlertSchedulerJob.class);

    private final AlertGenerationService generationService;
    private final AlertDispatcherService dispatcherService;
    private final SchedulerRunRepository schedulerRunRepository;
    private final Clock clock;

    public AlertSchedulerJob(
            AlertGenerationService generationService,
            AlertDispatcherService dispatcherService,
            SchedulerRunRepository schedulerRunRepository,
            Clock clock) {
        this.generationService = generationService;
        this.dispatcherService = dispatcherService;
        this.schedulerRunRepository = schedulerRunRepository;
        this.clock = clock;
    }

    @Scheduled(cron = "0 0 * * * *", zone = "Asia/Kolkata")
    @SchedulerLock(name = "hourlyAlertJob", lockAtLeastFor = "PT1M", lockAtMostFor = "PT15M")
    public void scheduledHourlyRun() {
        runHourlyJob();
    }

    public SchedulerRun runHourlyJob() {
        SchedulerRun run =
                schedulerRunRepository.save(
                        new SchedulerRun(UUID.randomUUID(), "HOURLY_ALERT_JOB", clock.instant()));
        try {
            int created = generationService.generateDueAlerts();
            dispatcherService.dispatchInAppAlerts();
            int emailsSent = dispatcherService.dispatchEmailAlerts();
            run.complete(clock.instant(), created, emailsSent);
            return schedulerRunRepository.save(run);
        } catch (Exception ex) {
            log.error("Hourly alert job failed", ex);
            run.fail(clock.instant(), ex.getMessage());
            return schedulerRunRepository.save(run);
        }
    }
}
