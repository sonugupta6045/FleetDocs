package com.fleetdocs.settings;

import com.fleetdocs.user.AppUser;
import com.fleetdocs.user.Role;
import java.time.Instant;
import java.util.UUID;

public record AdminUserDto(
        UUID id,
        String fullName,
        String email,
        Role role,
        boolean isActive,
        Instant lastLoginAt,
        Instant createdAt) {

    public static AdminUserDto from(AppUser u) {
        return new AdminUserDto(
                u.getId(),
                u.getFullName(),
                u.getEmail(),
                u.getRole(),
                u.isActive(),
                u.getLastLoginAt(),
                u.getCreatedAt());
    }
}
