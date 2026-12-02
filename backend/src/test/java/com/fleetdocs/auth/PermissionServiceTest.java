package com.fleetdocs.auth;

import static org.assertj.core.api.Assertions.assertThat;

import com.fleetdocs.user.AppUser;
import com.fleetdocs.user.Role;
import java.time.Instant;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class PermissionServiceTest {

    private final PermissionService permissionService = new PermissionService();

    @Test
    void adminCanManageSettingsAndRecords() {
        AppUser admin =
                new AppUser(UUID.randomUUID(), "admin@fleet.in", "hash", "Admin", Role.ADMIN, true, Instant.now());

        assertThat(permissionService.canManageSettings(admin)).isTrue();
        assertThat(permissionService.canManageRecords(admin)).isTrue();
    }

    @Test
    void userCanManageRecordsButCannotManageSettings() {
        AppUser user = new AppUser(UUID.randomUUID(), "user@fleet.in", "hash", "Owner", Role.USER, true, Instant.now());

        assertThat(permissionService.canManageSettings(user)).isFalse();
        assertThat(permissionService.canManageRecords(user)).isTrue();
    }

    @Test
    void inactiveAccountsHaveNoPermissions() {
        AppUser inactiveAdmin =
                new AppUser(UUID.randomUUID(), "old@fleet.in", "hash", "Old Admin", Role.ADMIN, false, Instant.now());

        assertThat(permissionService.canManageSettings(inactiveAdmin)).isFalse();
        assertThat(permissionService.canManageRecords(inactiveAdmin)).isFalse();
        assertThat(permissionService.canManageSettings((AppUser) null)).isFalse();
    }
}
