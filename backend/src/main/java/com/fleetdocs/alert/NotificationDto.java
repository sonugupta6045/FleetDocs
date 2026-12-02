package com.fleetdocs.alert;

import java.time.Instant;
import java.util.UUID;

public record NotificationDto(
        UUID id, String title, String message, String link, boolean isRead, Instant createdAt) {

    public static NotificationDto from(Notification n) {
        return new NotificationDto(
                n.getId(), n.getTitle(), n.getMessage(), n.getLink(), n.isRead(), n.getCreatedAt());
    }
}
