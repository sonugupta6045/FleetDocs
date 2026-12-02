package com.fleetdocs.auth;

import com.fleetdocs.user.AppUser;
import com.fleetdocs.user.Role;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;

@Service("permissionService")
public class PermissionService {

    public boolean canManageSettings(AppUser user) {
        return user != null && user.isActive() && user.getRole() == Role.ADMIN;
    }

    public boolean canManageRecords(AppUser user) {
        return user != null && user.isActive() && (user.getRole() == Role.ADMIN || user.getRole() == Role.USER);
    }

    public boolean canRestoreRecords(AppUser user) {
        return user != null && user.isActive() && user.getRole() == Role.ADMIN;
    }

    public boolean canManageSettings(Authentication authentication) {
        return extractUser(authentication).map(this::canManageSettings).orElse(false);
    }

    public boolean canManageRecords(Authentication authentication) {
        return extractUser(authentication).map(this::canManageRecords).orElse(false);
    }

    public boolean canRestoreRecords(Authentication authentication) {
        return extractUser(authentication).map(this::canRestoreRecords).orElse(false);
    }

    private java.util.Optional<AppUser> extractUser(Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated()) {
            return java.util.Optional.empty();
        }
        if (authentication.getPrincipal() instanceof AppUser user) {
            return java.util.Optional.of(user);
        }
        return java.util.Optional.empty();
    }
}
