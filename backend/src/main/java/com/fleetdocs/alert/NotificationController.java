package com.fleetdocs.alert;

import com.fleetdocs.auth.PermissionService;
import com.fleetdocs.common.api.BusinessException;
import com.fleetdocs.user.AppUser;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/notifications")
public class NotificationController {

    private final NotificationRepository notificationRepository;
    private final PermissionService permissionService;

    public NotificationController(
            NotificationRepository notificationRepository, PermissionService permissionService) {
        this.notificationRepository = notificationRepository;
        this.permissionService = permissionService;
    }

    @GetMapping
    @PreAuthorize("@permissionService.canManageRecords(authentication)")
    @Transactional(readOnly = true)
    public NotificationPageDto list(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            Authentication authentication) {
        AppUser user = requireUser(authentication);
        Page<Notification> result =
                notificationRepository.findByUserOrdered(
                        user.getId(), PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 50)));
        long unread = notificationRepository.countByUserIdAndIsReadFalse(user.getId());
        return new NotificationPageDto(
                result.getContent().stream().map(NotificationDto::from).toList(),
                unread,
                result.getNumber(),
                result.getSize(),
                result.getTotalElements(),
                result.getTotalPages());
    }

    @PostMapping("/read-all")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("@permissionService.canManageRecords(authentication)")
    @Transactional
    public void markAllRead(Authentication authentication) {
        AppUser user = requireUser(authentication);
        notificationRepository.markAllReadByUserId(user.getId());
    }

    @PostMapping("/{id}/read")
    @PreAuthorize("@permissionService.canManageRecords(authentication)")
    @Transactional
    public NotificationDto markRead(@PathVariable UUID id, Authentication authentication) {
        AppUser user = requireUser(authentication);
        Notification notification =
                notificationRepository
                        .findByIdAndUserId(id, user.getId())
                        .orElseThrow(
                                () ->
                                        new BusinessException(
                                                HttpStatus.NOT_FOUND,
                                                "NOTIFICATION_NOT_FOUND",
                                                "Notification not found"));
        notification.markRead();
        return NotificationDto.from(notificationRepository.save(notification));
    }

    private AppUser requireUser(Authentication authentication) {
        if (!permissionService.canManageRecords(authentication)
                || !(authentication.getPrincipal() instanceof AppUser user)) {
            throw new AccessDeniedException("Permission denied");
        }
        return user;
    }
}
