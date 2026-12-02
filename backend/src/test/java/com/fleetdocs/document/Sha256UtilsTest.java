package com.fleetdocs.document;

import static org.assertj.core.api.Assertions.assertThat;

import java.nio.charset.StandardCharsets;
import org.junit.jupiter.api.Test;

class Sha256UtilsTest {

    @Test
    void computesDeterministicHexDigest() {
        byte[] data = "fleetdocs-test".getBytes(StandardCharsets.UTF_8);
        String hash1 = Sha256Utils.sha256Hex(data);
        String hash2 = Sha256Utils.sha256Hex(data);

        assertThat(hash1).hasSize(64).isEqualTo(hash2);
        assertThat(Sha256Utils.sha256Hex("other".getBytes(StandardCharsets.UTF_8))).isNotEqualTo(hash1);
    }
}
