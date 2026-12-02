package com.fleetdocs;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Clock;
import java.time.ZoneId;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;

class SchemaAndSeedSmokeTest extends AbstractIntegrationTest {

    @Autowired
    private Clock clock;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Test
    void contextLoadsAndFlywayAppliesV1Schema() {
        assertThat(clock.getZone()).isEqualTo(ZoneId.of("Asia/Kolkata"));
        Integer tableCount = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'public'", Integer.class);
        assertThat(tableCount).isGreaterThanOrEqualTo(12);
    }
}
