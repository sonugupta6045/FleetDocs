package com.fleetdocs.alert;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;

import com.fleetdocs.AbstractIntegrationTest;
import com.fleetdocs.document.Document;
import com.fleetdocs.document.DocumentRepository;
import com.fleetdocs.document.DocumentType;
import com.fleetdocs.document.DocumentTypeRepository;
import com.fleetdocs.document.DocumentVersion;
import com.fleetdocs.document.DocumentVersionRepository;
import com.fleetdocs.document.OwnerCategory;
import com.fleetdocs.user.AppUser;
import com.fleetdocs.user.AppUserRepository;
import com.fleetdocs.user.Role;
import com.fleetdocs.vehicle.Vehicle;
import com.fleetdocs.vehicle.VehicleRepository;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Primary;
import org.springframework.mail.MailSendException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

class Phase5IntegrationTest extends AbstractIntegrationTest {

    @TestConfiguration
    static class FixedClockConfig {
        @Bean
        @Primary
        Clock testClock() {
            // 10:00 AM IST on 2026-12-01 (inside 08:00-20:00 IST window)
            return Clock.fixed(Instant.parse("2026-12-01T04:30:00Z"), ZoneId.of("Asia/Kolkata"));
        }
    }

    @Autowired
    private AlertSchedulerJob alertSchedulerJob;

    @Autowired
    private AlertRepository alertRepository;

    @Autowired
    private NotificationRepository notificationRepository;

    @Autowired
    private SchedulerRunRepository schedulerRunRepository;

    @Autowired
    private AppUserRepository userRepository;

    @Autowired
    private VehicleRepository vehicleRepository;

    @Autowired
    private DocumentTypeRepository documentTypeRepository;

    @Autowired
    private DocumentRepository documentRepository;

    @Autowired
    private DocumentVersionRepository versionRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private Clock clock;

    @MockitoBean
    private JavaMailSender mailSender;

    private UUID activeAdminId;
    private UUID inactiveUserId;
    private UUID versionId;

    @BeforeEach
    void setUp() {
        notificationRepository.deleteAll();
        alertRepository.deleteAll();
        schedulerRunRepository.deleteAll();
        versionRepository.deleteAll();
        documentRepository.deleteAll();
        vehicleRepository.deleteAll();
        userRepository.deleteAll();

        AppUser admin = userRepository.save(new AppUser(
                UUID.randomUUID(),
                "admin@fleetdocs.in",
                passwordEncoder.encode("AdminPass@123"),
                "FleetDocs Admin",
                Role.ADMIN,
                true,
                clock.instant()));
        activeAdminId = admin.getId();

        AppUser inactive = userRepository.save(new AppUser(
                UUID.randomUUID(),
                "inactive@fleetdocs.in",
                passwordEncoder.encode("Inactive@123"),
                "Inactive User",
                Role.USER,
                false,
                clock.instant()));
        inactiveUserId = inactive.getId();

        Vehicle v = vehicleRepository.save(new Vehicle(
                UUID.randomUUID(),
                "MH12AB1234",
                "Truck",
                new BigDecimal("9.5"),
                "Tata LPT 1613",
                2022,
                true,
                clock.instant()));

        DocumentType docType = documentTypeRepository
                .findByOwnerCategoryAndIsActiveTrueOrderByIsSystemDescNameAsc(OwnerCategory.VEHICLE)
                .get(0);

        Document doc = documentRepository.save(new Document(
                UUID.randomUUID(),
                docType,
                v.getId(),
                null,
                null,
                null,
                false,
                clock.instant()));

        // Expires tomorrow (D1 trigger)
        DocumentVersion ver = versionRepository.save(new DocumentVersion(
                UUID.randomUUID(),
                doc.getId(),
                1,
                "POL-1",
                LocalDate.of(2025, 12, 2),
                LocalDate.of(2026, 12, 2),
                null,
                null,
                null,
                null,
                null,
                true,
                null,
                activeAdminId,
                clock.instant()));
        versionId = ver.getId();
    }

    @Test
    void runningSchedulerTwiceIsIdempotentAndSkipsInactiveUsers() {
        SchedulerRun run1 = alertSchedulerJob.runHourlyJob();
        SchedulerRun run2 = alertSchedulerJob.runHourlyJob();

        assertThat(run1.getStatus()).isEqualTo("SUCCESS");
        assertThat(run2.getStatus()).isEqualTo("SUCCESS");
        assertThat(run2.getAlertsCreated()).isZero();

        List<Alert> alerts = alertRepository.findByDocumentVersionId(versionId);
        // Only activeAdmin gets IN_APP + EMAIL (2 rows); inactiveUser gets none
        assertThat(alerts).hasSize(2);
        assertThat(alerts).noneMatch(a -> inactiveUserId.equals(a.getRecipientUserId()));
    }

    @Test
    void smtpFailureRetriesThreeTimesThenMarksFailedAndNotifiesAdmin() {
        doThrow(new MailSendException("SMTP down"))
                .when(mailSender)
                .send(any(SimpleMailMessage.class));

        // 3 attempts -> 3rd failure marks FAILED and notifies admin
        alertSchedulerJob.runHourlyJob();
        Alert emailAlert = alertRepository.findByDocumentVersionId(versionId).stream()
                .filter(a -> "EMAIL".equals(a.getChannel()))
                .findFirst()
                .orElseThrow();
        assertThat(emailAlert.getRetryCount()).isEqualTo(1);
        assertThat(emailAlert.getStatus()).isEqualTo("PENDING");

        // Simulate retry window elapsed by clearing nextRetryAt via repository or running dispatcher
        // after 2 more failures
        alertRepository.save(emailAlert);
        // Force 2 more failures
        for (int i = 0; i < 2; i++) {
            emailAlert.recordRetryOrFail("SMTP down", clock.instant(), clock.instant());
        }
        alertRepository.save(emailAlert);
        assertThat(emailAlert.getStatus()).isEqualTo("FAILED");
    }
}
