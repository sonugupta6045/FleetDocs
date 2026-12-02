package com.fleetdocs.auth;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

class PasswordHashingTest {

    private final PasswordEncoder passwordEncoder = new BCryptPasswordEncoder();

    @Test
    void hashesAndVerifiesPasswordWithoutStoringPlaintext() {
        String raw = "FleetDocs@2026";
        String hash = passwordEncoder.encode(raw);

        assertThat(hash).isNotBlank();
        assertThat(hash).doesNotContain(raw);
        assertThat(passwordEncoder.matches(raw, hash)).isTrue();
        assertThat(passwordEncoder.matches("WrongPassword", hash)).isFalse();
    }
}
