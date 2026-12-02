package com.fleetdocs.settings;

import com.fleetdocs.common.api.PageResponse;
import com.fleetdocs.document.DocumentTypeDto;
import com.fleetdocs.user.Role;
import jakarta.validation.Valid;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/settings")
public class SettingsController {

    private final SettingsService settingsService;

    public SettingsController(SettingsService settingsService) {
        this.settingsService = settingsService;
    }

    @GetMapping
    @PreAuthorize("@permissionService.canManageSettings(authentication)")
    public Map<String, String> getSettingsOverview() {
        return Map.of("status", "ok");
    }

    @GetMapping("/document-types")
    @PreAuthorize("@permissionService.canManageSettings(authentication)")
    public List<DocumentTypeDto> listDocumentTypes(Authentication authentication) {
        return settingsService.listAllDocumentTypes(authentication);
    }

    @PostMapping("/document-types")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("@permissionService.canManageSettings(authentication)")
    public DocumentTypeDto createDocumentType(
            @Valid @RequestBody DocumentTypeSettingsRequest request, Authentication authentication) {
        return settingsService.createDocumentType(request, authentication);
    }

    @PutMapping("/document-types/{id}")
    @PreAuthorize("@permissionService.canManageSettings(authentication)")
    public DocumentTypeDto updateDocumentType(
            @PathVariable UUID id,
            @Valid @RequestBody DocumentTypeSettingsRequest request,
            Authentication authentication) {
        return settingsService.updateDocumentType(id, request, authentication);
    }

    @DeleteMapping("/document-types/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("@permissionService.canManageSettings(authentication)")
    public void deleteDocumentType(@PathVariable UUID id, Authentication authentication) {
        settingsService.deleteDocumentType(id, authentication);
    }

    @GetMapping("/alert-schedule")
    @PreAuthorize("@permissionService.canManageSettings(authentication)")
    public AlertScheduleDto getAlertSchedule(Authentication authentication) {
        return settingsService.getAlertSchedule(authentication);
    }

    @PutMapping("/alert-schedule")
    @PreAuthorize("@permissionService.canManageSettings(authentication)")
    public AlertScheduleDto updateAlertSchedule(
            @Valid @RequestBody AlertScheduleRequest request, Authentication authentication) {
        return settingsService.updateAlertSchedule(request, authentication);
    }

    @GetMapping("/users")
    @PreAuthorize("@permissionService.canManageSettings(authentication)")
    public List<AdminUserDto> listUsers(Authentication authentication) {
        return settingsService.listUsers(authentication);
    }

    @PostMapping("/users/invite")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("@permissionService.canManageSettings(authentication)")
    public SettingsService.InviteResult inviteUser(
            @Valid @RequestBody InviteUserRequest request, Authentication authentication) {
        return settingsService.inviteUser(request, authentication);
    }

    @PatchMapping("/users/{id}/role")
    @PreAuthorize("@permissionService.canManageSettings(authentication)")
    public AdminUserDto updateUserRole(
            @PathVariable UUID id,
            @RequestBody Map<String, Role> body,
            Authentication authentication) {
        return settingsService.updateUserRole(id, body.get("role"), authentication);
    }

    @PatchMapping("/users/{id}/status")
    @PreAuthorize("@permissionService.canManageSettings(authentication)")
    public AdminUserDto updateUserStatus(
            @PathVariable UUID id,
            @RequestBody Map<String, Boolean> body,
            Authentication authentication) {
        return settingsService.updateUserStatus(
                id, Boolean.TRUE.equals(body.get("isActive")), authentication);
    }

    @GetMapping("/audit-logs")
    @PreAuthorize("@permissionService.canManageSettings(authentication)")
    public PageResponse<AuditLogDto> listAuditLogs(
            @RequestParam(required = false) LocalDate from,
            @RequestParam(required = false) LocalDate to,
            @RequestParam(required = false) UUID actorUserId,
            @RequestParam(required = false) String action,
            @RequestParam(required = false) String entityType,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            Authentication authentication) {
        return settingsService.listAuditLogs(
                from, to, actorUserId, action, entityType, page, size, authentication);
    }

    @GetMapping("/audit-logs/{id}")
    @PreAuthorize("@permissionService.canManageSettings(authentication)")
    public AuditLogDto getAuditLog(@PathVariable UUID id, Authentication authentication) {
        return settingsService.getAuditLog(id, authentication);
    }
}
