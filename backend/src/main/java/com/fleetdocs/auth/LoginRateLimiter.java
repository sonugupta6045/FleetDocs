package com.fleetdocs.auth;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.stereotype.Component;

@Component
public class LoginRateLimiter {

    private static final int MAX_ATTEMPTS = 5;
    private static final Duration LOCKOUT_DURATION = Duration.ofMinutes(15);

    private final Clock clock;
    private final Map<String, AttemptState> attemptsByKey = new ConcurrentHashMap<>();

    public LoginRateLimiter(Clock clock) {
        this.clock = clock;
    }

    public boolean isBlocked(String email, String ipAddress) {
        Instant now = clock.instant();
        return isKeyBlocked(emailKey(email), now) || isKeyBlocked(ipKey(ipAddress), now);
    }

    public void recordFailure(String email, String ipAddress) {
        Instant now = clock.instant();
        incrementKey(emailKey(email), now);
        incrementKey(ipKey(ipAddress), now);
    }

    public void reset(String email, String ipAddress) {
        attemptsByKey.remove(emailKey(email));
        attemptsByKey.remove(ipKey(ipAddress));
    }

    private boolean isKeyBlocked(String key, Instant now) {
        AttemptState state = attemptsByKey.get(key);
        if (state == null) {
            return false;
        }
        if (state.windowExpiresAt().isBefore(now)) {
            attemptsByKey.remove(key);
            return false;
        }
        return state.count() >= MAX_ATTEMPTS;
    }

    private void incrementKey(String key, Instant now) {
        attemptsByKey.compute(key, (k, existing) -> {
            if (existing == null || existing.windowExpiresAt().isBefore(now)) {
                return new AttemptState(1, now.plus(LOCKOUT_DURATION));
            }
            return new AttemptState(existing.count() + 1, existing.windowExpiresAt());
        });
    }

    private static String emailKey(String email) {
        return "email:" + (email == null ? "" : email.trim().toLowerCase());
    }

    private static String ipKey(String ipAddress) {
        return "ip:" + (ipAddress == null ? "unknown" : ipAddress.trim());
    }

    private record AttemptState(int count, Instant windowExpiresAt) {}
}
