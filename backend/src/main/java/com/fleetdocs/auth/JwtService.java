package com.fleetdocs.auth;

import com.fleetdocs.user.AppUser;
import com.fleetdocs.user.Role;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.Instant;
import java.util.Date;
import java.util.Optional;
import java.util.UUID;
import javax.crypto.SecretKey;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

@Service
public class JwtService {

    private final SecretKey signingKey;
    private final Clock clock;
    private final long expirationSeconds;
    private final long rememberMeExpirationSeconds;

    public JwtService(
            @Value("${app.jwt.secret}") String secret,
            Clock clock,
            @Value("${app.jwt.expiration-seconds:86400}") long expirationSeconds,
            @Value("${app.jwt.remember-me-expiration-seconds:2592000}") long rememberMeExpirationSeconds) {
        if (secret == null || secret.getBytes(StandardCharsets.UTF_8).length < 32) {
            throw new IllegalStateException("JWT_SECRET environment variable must be set and at least 32 bytes long");
        }
        this.signingKey = Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
        this.clock = clock;
        this.expirationSeconds = expirationSeconds;
        this.rememberMeExpirationSeconds = rememberMeExpirationSeconds;
    }

    public String generateToken(AppUser user, boolean rememberMe) {
        Instant now = clock.instant();
        long ttl = rememberMe ? rememberMeExpirationSeconds : expirationSeconds;
        Instant expiresAt = now.plusSeconds(ttl);
        return Jwts.builder()
                .subject(user.getId().toString())
                .claim("email", user.getEmail())
                .claim("role", user.getRole().name())
                .issuedAt(Date.from(now))
                .expiration(Date.from(expiresAt))
                .signWith(signingKey)
                .compact();
    }

    public long getMaxAgeSeconds(boolean rememberMe) {
        return rememberMe ? rememberMeExpirationSeconds : expirationSeconds;
    }

    public Optional<JwtPayload> parseToken(String token) {
        try {
            Claims claims = Jwts.parser()
                    .verifyWith(signingKey)
                    .clock(() -> Date.from(clock.instant()))
                    .build()
                    .parseSignedClaims(token)
                    .getPayload();
            UUID userId = UUID.fromString(claims.getSubject());
            String email = claims.get("email", String.class);
            Role role = Role.valueOf(claims.get("role", String.class));
            return Optional.of(new JwtPayload(userId, email, role));
        } catch (JwtException | IllegalArgumentException ex) {
            return Optional.empty();
        }
    }

    public record JwtPayload(UUID userId, String email, Role role) {}
}
