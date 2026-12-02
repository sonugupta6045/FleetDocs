package com.fleetdocs.alert;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "scheduler_run")
public class SchedulerRun {

    @Id
    private UUID id;

    @Column(name = "job_name", nullable = false, length = 128)
    private String jobName;

    @Column(name = "started_at", nullable = false)
    private Instant startedAt;

    @Column(name = "finished_at")
    private Instant finishedAt;

    @Column(nullable = false, length = 32)
    private String status;

    @Column(name = "alerts_created", nullable = false)
    private int alertsCreated;

    @Column(name = "emails_sent", nullable = false)
    private int emailsSent;

    @Column(name = "error_message", columnDefinition = "TEXT")
    private String errorMessage;

    protected SchedulerRun() {}

    public SchedulerRun(UUID id, String jobName, Instant startedAt) {
        this.id = id;
        this.jobName = jobName;
        this.startedAt = startedAt;
        this.status = "RUNNING";
    }

    public UUID getId() {
        return id;
    }

    public String getJobName() {
        return jobName;
    }

    public Instant getStartedAt() {
        return startedAt;
    }

    public Instant getFinishedAt() {
        return finishedAt;
    }

    public String getStatus() {
        return status;
    }

    public int getAlertsCreated() {
        return alertsCreated;
    }

    public int getEmailsSent() {
        return emailsSent;
    }

    public String getErrorMessage() {
        return errorMessage;
    }

    public void complete(Instant finishedAt, int alertsCreated, int emailsSent) {
        this.finishedAt = finishedAt;
        this.status = "SUCCESS";
        this.alertsCreated = alertsCreated;
        this.emailsSent = emailsSent;
    }

    public void fail(Instant finishedAt, String errorMessage) {
        this.finishedAt = finishedAt;
        this.status = "FAILED";
        this.errorMessage = errorMessage;
    }
}
