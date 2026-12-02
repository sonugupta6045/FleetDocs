package com.fleetdocs.dashboard;

import java.util.List;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1")
public class DashboardController {

    private final DashboardService dashboardService;

    public DashboardController(DashboardService dashboardService) {
        this.dashboardService = dashboardService;
    }

    @GetMapping("/dashboard")
    @PreAuthorize("@permissionService.canManageRecords(authentication)")
    public DashboardDto dashboard(
            @RequestParam(defaultValue = "ALL") String section, Authentication authentication) {
        return dashboardService.getDashboard(section, authentication);
    }

    @GetMapping("/activity")
    @PreAuthorize("@permissionService.canManageRecords(authentication)")
    public List<ActivityItemDto> activity(Authentication authentication) {
        return dashboardService.recentActivity(authentication);
    }
}
