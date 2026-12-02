package com.fleetdocs.alert;

import com.fleetdocs.common.api.PageResponse;
import java.time.LocalDate;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1")
public class AlertController {

    private final AlertQueryService alertQueryService;
    private final AlertSchedulerJob alertSchedulerJob;

    public AlertController(
            AlertQueryService alertQueryService, AlertSchedulerJob alertSchedulerJob) {
        this.alertQueryService = alertQueryService;
        this.alertSchedulerJob = alertSchedulerJob;
    }

    @GetMapping("/alerts")
    @PreAuthorize("@permissionService.canManageRecords(authentication)")
    public PageResponse<AlertDto> listAlerts(
            @RequestParam(defaultValue = "upcoming") String tab,
            @RequestParam(defaultValue = "ALL") String section,
            @RequestParam(defaultValue = "ALL") String status,
            @RequestParam(required = false) LocalDate from,
            @RequestParam(required = false) LocalDate to,
            @RequestParam(defaultValue = "") String search,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            Authentication authentication) {
        return alertQueryService.listAlerts(
                tab, section, status, from, to, search, page, size, authentication);
    }

    @GetMapping("/scheduler/last-run")
    @PreAuthorize("@permissionService.canManageRecords(authentication)")
    public SchedulerRunDto lastRun(Authentication authentication) {
        return alertQueryService.getLastRun(authentication);
    }

    @PostMapping("/scheduler/run")
    @PreAuthorize("@permissionService.canManageSettings(authentication)")
    public SchedulerRunDto triggerManualRun() {
        return SchedulerRunDto.from(alertSchedulerJob.runHourlyJob());
    }
}
