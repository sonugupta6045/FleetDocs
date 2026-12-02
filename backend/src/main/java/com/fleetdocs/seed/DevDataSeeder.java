package com.fleetdocs.seed;

import java.math.BigDecimal;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
@Profile("dev")
public class DevDataSeeder implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(DevDataSeeder.class);

    private final JdbcTemplate jdbcTemplate;
    private final PasswordEncoder passwordEncoder;
    private final String adminEmail;
    private final String adminPassword;
    private final String userEmail;
    private final String userPassword;

    public DevDataSeeder(
            JdbcTemplate jdbcTemplate,
            PasswordEncoder passwordEncoder,
            @Value("${app.seed.admin-email:}") String adminEmail,
            @Value("${app.seed.admin-password:}") String adminPassword,
            @Value("${app.seed.user-email:}") String userEmail,
            @Value("${app.seed.user-password:}") String userPassword) {
        this.jdbcTemplate = jdbcTemplate;
        this.passwordEncoder = passwordEncoder;
        this.adminEmail = adminEmail;
        this.adminPassword = adminPassword;
        this.userEmail = userEmail;
        this.userPassword = userPassword;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        seedUser(adminEmail, adminPassword, "FleetDocs Admin", "ADMIN", "+919820011223");
        seedUser(userEmail, userPassword, "FleetDocs Owner", "USER", "+919820044556");

        seedVehicle("MH12AB1234", "Truck", new BigDecimal("9.5"));
        seedVehicle("MH14CD5678", "Tanker", new BigDecimal("16.0"));
        seedVehicle("KA01EF9012", "Mini truck", new BigDecimal("2.5"));

        seedDriver("Ramesh Patil", "+919823011223", "MH12 20180045123", "Plot 42, Transport Nagar, Nigdi, Pune 411044");
        seedDriver("Suresh Kumar", "+919845033445", "KA01 20190088210", "14, Peenya Industrial Area, Bengaluru 560058");
        seedDriver("Anil Sharma", "+919765455667", "MH14 20160012987", "Sector 7, Bhosari MIDC, Pune 411026");

        seedCompany(
                "Sai Logistics Pvt Ltd",
                "27AABCS1234A1Z5",
                "Rajesh Sharma",
                "+919822144552",
                "rajesh@sailogistics.in",
                "Plot B-14, MIDC Bhosari, Industrial Estate, Pune, Maharashtra 411026");

        seedDocumentType("Registration Certificate (RC)", "VEHICLE", false, true);
        seedDocumentType("Insurance", "VEHICLE", false, true);
        seedDocumentType("PUC", "VEHICLE", false, true);
        seedDocumentType("Fitness Certificate", "VEHICLE", false, true);
        seedDocumentType("Permit", "VEHICLE", false, true);
        seedDocumentType("Road Tax", "VEHICLE", false, true);

        seedDocumentType("Driving Licence", "DRIVER", false, true);
        seedDocumentType("Medical Fitness", "DRIVER", false, false);
        seedDocumentType("Aadhaar Card", "DRIVER", true, false);
        seedDocumentType("PAN Card", "DRIVER", true, false);

        seedDocumentType("GST Certificate", "COMPANY", true, true);
        seedDocumentType("Transport Licence", "COMPANY", false, true);

        log.info("Dev seed check completed");
    }

    private void seedUser(String email, String rawPassword, String fullName, String role, String phone) {
        if (email == null || email.isBlank() || rawPassword == null || rawPassword.isBlank()) {
            return;
        }
        Integer count =
                jdbcTemplate.queryForObject("SELECT COUNT(*) FROM app_user WHERE email = ?", Integer.class, email);
        if (count != null && count == 0) {
            jdbcTemplate.update(
                    "INSERT INTO app_user (id, email, password_hash, full_name, role, phone) VALUES (?, ?, ?, ?, ?, ?)",
                    UUID.randomUUID(),
                    email,
                    passwordEncoder.encode(rawPassword),
                    fullName,
                    role,
                    phone);
        } else {
            jdbcTemplate.update(
                    "UPDATE app_user SET phone = ? WHERE email = ? AND phone IS NULL",
                    phone,
                    email);
        }
    }

    private void seedVehicle(String vehicleNumber, String vehicleType, BigDecimal capacityTons) {
        Integer count = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM vehicle WHERE vehicle_number = ? AND deleted_at IS NULL",
                Integer.class,
                vehicleNumber);
        if (count != null && count == 0) {
            jdbcTemplate.update(
                    "INSERT INTO vehicle (id, vehicle_number, vehicle_type, capacity_tons) VALUES (?, ?, ?, ?)",
                    UUID.randomUUID(),
                    vehicleNumber,
                    vehicleType,
                    capacityTons);
        }
    }

    private void seedDriver(String fullName, String phone, String licenseNumber, String address) {
        Integer count = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM driver WHERE full_name = ? AND deleted_at IS NULL", Integer.class, fullName);
        if (count != null && count == 0) {
            jdbcTemplate.update(
                    "INSERT INTO driver (id, full_name, phone, license_number, address) VALUES (?, ?, ?, ?, ?)",
                    UUID.randomUUID(),
                    fullName,
                    phone,
                    licenseNumber,
                    address);
        }
    }

    private void seedCompany(
            String name, String gstNumber, String contactName, String phone, String email, String address) {
        Integer count = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM company WHERE gst_number = ? AND deleted_at IS NULL", Integer.class, gstNumber);
        if (count != null && count == 0) {
            jdbcTemplate.update(
                    "INSERT INTO company (id, name, gst_number, contact_name, phone, email, address) VALUES (?, ?, ?, ?, ?, ?, ?)",
                    UUID.randomUUID(),
                    name,
                    gstNumber,
                    contactName,
                    phone,
                    email,
                    address);
        }
    }

    private void seedDocumentType(String name, String ownerCategory, boolean noExpiry, boolean isMandatory) {
        jdbcTemplate.update(
                "INSERT INTO document_type (id, name, owner_category, no_expiry, is_mandatory, is_system) "
                        + "VALUES (?, ?, ?, ?, ?, TRUE) ON CONFLICT (name, owner_category) DO NOTHING",
                UUID.randomUUID(),
                name,
                ownerCategory,
                noExpiry,
                isMandatory);
    }
}
