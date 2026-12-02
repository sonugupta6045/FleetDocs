package com.fleetdocs.settings;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;

@Entity
@Table(name = "app_settings")
public class AppSettings {

    @Id
    @Column(length = 64)
    private String id;

    @Column(name = "default_reminder_days", nullable = false, columnDefinition = "integer[]")
    private Integer[] defaultReminderDays;

    @Column(name = "daily_summary_time", nullable = false, length = 5)
    private String dailySummaryTime;

    @Column(name = "quiet_hours_enabled", nullable = false)
    private boolean quietHoursEnabled;

    @Column(name = "quiet_hours_start", nullable = false, length = 5)
    private String quietHoursStart;

    @Column(name = "quiet_hours_end", nullable = false, length = 5)
    private String quietHoursEnd;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected AppSettings() {}

    public String getId() {
        return id;
    }

    public Integer[] getDefaultReminderDays() {
        return defaultReminderDays;
    }

    public String getDailySummaryTime() {
        return dailySummaryTime;
    }

    public boolean isQuietHoursEnabled() {
        return quietHoursEnabled;
    }

    public String getQuietHoursStart() {
        return quietHoursStart;
    }

    public String getQuietHoursEnd() {
        return quietHoursEnd;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }

    public void update(
            Integer[] defaultReminderDays,
            String dailySummaryTime,
            boolean quietHoursEnabled,
            String quietHoursStart,
            String quietHoursEnd,
            Instant updatedAt) {
        this.defaultReminderDays = defaultReminderDays;
        this.dailySummaryTime = dailySummaryTime;
        this.quietHoursEnabled = quietHoursEnabled;
        this.quietHoursStart = quietHoursStart;
        this.quietHoursEnd = quietHoursEnd;
        this.updatedAt = updatedAt;
    }
}
