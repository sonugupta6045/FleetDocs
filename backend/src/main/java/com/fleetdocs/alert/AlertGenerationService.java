package com.fleetdocs.alert;

import com.fleetdocs.company.Company;
import com.fleetdocs.company.CompanyRepository;
import com.fleetdocs.document.Document;
import com.fleetdocs.document.DocumentRepository;
import com.fleetdocs.document.DocumentVersion;
import com.fleetdocs.document.DocumentVersionRepository;
import com.fleetdocs.driver.Driver;
import com.fleetdocs.driver.DriverRepository;
import com.fleetdocs.user.AppUser;
import com.fleetdocs.user.AppUserRepository;
import com.fleetdocs.user.Role;
import com.fleetdocs.vehicle.Vehicle;
import com.fleetdocs.vehicle.VehicleRepository;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.util.Arrays;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AlertGenerationService {

    private final DocumentRepository documentRepository;
    private final DocumentVersionRepository versionRepository;
    private final VehicleRepository vehicleRepository;
    private final DriverRepository driverRepository;
    private final CompanyRepository companyRepository;
    private final AppUserRepository appUserRepository;
    private final AlertRepository alertRepository;
    private final Clock clock;

    public AlertGenerationService(
            DocumentRepository documentRepository,
            DocumentVersionRepository versionRepository,
            VehicleRepository vehicleRepository,
            DriverRepository driverRepository,
            CompanyRepository companyRepository,
            AppUserRepository appUserRepository,
            AlertRepository alertRepository,
            Clock clock) {
        this.documentRepository = documentRepository;
        this.versionRepository = versionRepository;
        this.vehicleRepository = vehicleRepository;
        this.driverRepository = driverRepository;
        this.companyRepository = companyRepository;
        this.appUserRepository = appUserRepository;
        this.alertRepository = alertRepository;
        this.clock = clock;
    }

    public List<AppUser> getActiveRecipients() {
        return appUserRepository.findAll().stream()
                .filter(u -> u.isActive() && (u.getRole() == Role.USER || u.getRole() == Role.ADMIN))
                .toList();
    }

    @Transactional
    public int generateDueAlerts() {
        Instant now = clock.instant();
        LocalDate todayIst = LocalDate.now(clock.withZone(QuietHours.IST));
        List<AppUser> recipients = getActiveRecipients();
        if (recipients.isEmpty()) {
            return 0;
        }

        Set<UUID> activeOwnerIds = loadActiveOwnerIds();
        Map<UUID, DocumentVersion> currentByDocId =
                versionRepository.findByIsCurrentTrue().stream()
                        .collect(Collectors.toMap(DocumentVersion::getDocumentId, v -> v, (a, b) -> a));

        int insertedCount = 0;
        for (Document doc : documentRepository.findAllActiveWithType()) {
            if (!activeOwnerIds.contains(doc.getOwnerId())) {
                continue;
            }
            if (doc.isNoExpiry() || doc.getDocumentType().isNoExpiry()) {
                continue;
            }
            DocumentVersion version = currentByDocId.get(doc.getId());
            if (version == null || version.getExpiryDate() == null) {
                continue;
            }

            List<Integer> reminderDays =
                    doc.getDocumentType().getReminderDays() == null
                            ? List.of(30, 15, 7, 1)
                            : Arrays.asList(doc.getDocumentType().getReminderDays());

            Optional<String> triggerOpt =
                    AlertTriggerCalculator.evaluateTrigger(
                            version.getExpiryDate(), false, reminderDays, todayIst);
            if (triggerOpt.isEmpty()) {
                continue;
            }
            String trigger = triggerOpt.get();
            Instant emailScheduledFor = QuietHours.nextAllowedWindow(now, QuietHours.IST);

            for (AppUser recipient : recipients) {
                insertedCount +=
                        alertRepository.insertIfAbsent(
                                UUID.randomUUID(),
                                version.getId(),
                                trigger,
                                "IN_APP",
                                recipient.getId(),
                                now,
                                now);
                insertedCount +=
                        alertRepository.insertIfAbsent(
                                UUID.randomUUID(),
                                version.getId(),
                                trigger,
                                "EMAIL",
                                recipient.getId(),
                                emailScheduledFor,
                                now);
            }
        }
        return insertedCount;
    }

    private Set<UUID> loadActiveOwnerIds() {
        Set<UUID> ids = new HashSet<>();
        for (Vehicle v : vehicleRepository.findAll()) {
            if (v.getDeletedAt() == null && v.isActive()) ids.add(v.getId());
        }
        for (Driver d : driverRepository.findAll()) {
            if (d.getDeletedAt() == null && d.isActive()) ids.add(d.getId());
        }
        for (Company c : companyRepository.findAll()) {
            if (c.getDeletedAt() == null && c.isActive()) ids.add(c.getId());
        }
        return ids;
    }
}
