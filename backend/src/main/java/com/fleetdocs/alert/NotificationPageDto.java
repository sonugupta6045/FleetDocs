package com.fleetdocs.alert;

import java.util.List;

public record NotificationPageDto(
        List<NotificationDto> items,
        long unreadCount,
        int page,
        int size,
        long totalElements,
        int totalPages) {}
