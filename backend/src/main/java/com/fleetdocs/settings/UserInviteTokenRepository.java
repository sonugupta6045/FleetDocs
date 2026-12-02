package com.fleetdocs.settings;

import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface UserInviteTokenRepository extends JpaRepository<UserInviteToken, UUID> {

    Optional<UserInviteToken> findByTokenHash(String tokenHash);
}
