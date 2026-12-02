package com.fleetdocs.auth;

import com.fleetdocs.user.AppUser;
import com.fleetdocs.user.Role;
import java.time.Instant;
import java.util.UUID;

public record UserDto(
        UUID id,
        String name,
        String email,
        String phone,
        Role role,
        boolean isActive,
        Instant createdAt,
        Instant lastLoginAt) {

    public static UserDto from(AppUser user) {
        return new UserDto(
                user.getId(),
                user.getFullName(),
                user.getEmail(),
                user.getPhone(),
                user.getRole(),
                user.isActive(),
                user.getCreatedAt(),
                user.getLastLoginAt());
    }
}
