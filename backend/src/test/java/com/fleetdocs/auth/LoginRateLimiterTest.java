package com.fleetdocs.auth;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneId;
import org.junit.jupiter.api.Test;

class LoginRateLimiterTest {

    @Test
    void blocksAfterFiveFailuresAndResetsOnSuccess() {
        Clock clock = Clock.fixed(Instant.parse("2026-12-01T10:00:00Z"), ZoneId.of("Asia/Kolkata"));
        LoginRateLimiter limiter = new LoginRateLimiter(clock);

        for (int i = 0; i < 4; i++) {
            limiter.recordFailure("user@fleet.in", "127.0.0.1");
            assertThat(limiter.isBlocked("user@fleet.in", "127.0.0.1")).isFalse();
        }

        limiter.recordFailure("user@fleet.in", "127.0.0.1");
        assertThat(limiter.isBlocked("user@fleet.in", "127.0.0.1")).isTrue();

        limiter.reset("user@fleet.in", "127.0.0.1");
        assertThat(limiter.isBlocked("user@fleet.in", "127.0.0.1")).isFalse();
    }
}
