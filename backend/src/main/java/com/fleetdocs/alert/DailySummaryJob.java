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
import com.fleetdocs.vehicle.Vehicle;
import com.fleetdocs.vehicle.VehicleNumberUtils;
import com.fleetdocs.vehicle.VehicleRepository;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;
import net.javacrumbs.shedlock.spring.annotation.SchedulerLock;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
public class DailySummaryJob {

    private static final Logger log = LoggerFactory.getLogger(DailySummaryJob.class);

    private final AlertGenerationService generationService;
    private final DocumentRepository documentRepository;
    private final DocumentVersionRepository versionRepository;
    private final VehicleRepository vehicleRepository;
    private final DriverRepository driverRepository;
    private final CompanyRepository companyRepository;
    private final JavaMailSender mailSender;
    private final Clock clock;
    private final String mailFrom;

    public DailySummaryJob(
            AlertGenerationService generationService,
            DocumentRepository documentRepository,
            DocumentVersionRepository versionRepository,
            VehicleRepository vehicleRepository,
            DriverRepository driverRepository,
            CompanyRepository companyRepository,
            JavaMailSender mailSender,
            Clock clock,
            @Value("${spring.mail.from:alerts@fleetdocs.in}") String mailFrom) {
        this.generationService = generationService;
        this.documentRepository = documentRepository;
        this.versionRepository = versionRepository;
        this.vehicleRepository = vehicleRepository;
        this.driverRepository = driverRepository;
        this.companyRepository = companyRepository;
        this.mailSender = mailSender;
        this.clock = clock;
        this.mailFrom = mailFrom;
    }

    @Scheduled(cron = "0 0 8 * * *", zone = "Asia/Kolkata")
    @SchedulerLock(name = "dailySummaryJob", lockAtLeastFor = "PT1M", lockAtMostFor = "PT15M")
    public void sendDailySummary() {
        Instant now = clock.instant();
        if (!QuietHours.isAllowed(now, QuietHours.IST)) {
            return;
        }
        LocalDate todayIst = LocalDate.now(clock.withZone(QuietHours.IST));
        Map<UUID, String> ownerNames = loadActiveOwnerNames();
        Map<UUID, DocumentVersion> currentVersions =
                versionRepository.findByIsCurrentTrue().stream()
                        .collect(Collectors.toMap(DocumentVersion::getDocumentId, v -> v, (a, b) -> a));

        Map<String, List<String>> grouped = new LinkedHashMap<>();
        for (Document doc : documentRepository.findAllActiveWithType()) {
            String ownerName = ownerNames.get(doc.getOwnerId());
            if (ownerName == null || doc.isNoExpiry() || doc.getDocumentType().isNoExpiry()) {
                continue;
            }
            DocumentVersion ver = currentVersions.get(doc.getId());
            if (ver == null || ver.getExpiryDate() == null) {
                continue;
            }
            long daysLeft = ChronoUnit.DAYS.between(todayIst, ver.getExpiryDate());
            if (daysLeft <= 30) {
                String label = doc.getOwnerCategory() + ": " + ownerName;
                grouped.computeIfAbsent(label, k -> new ArrayList<>())
                        .add(doc.getDocumentType().getName() + " (expires " + ver.getExpiryDate() + ", " + daysLeft + "d)");
            }
        }

        if (grouped.isEmpty()) {
            return;
        }

        StringBuilder body = new StringBuilder("Daily FleetDocs Compliance Summary (expiring within 30 days):\n\n");
        grouped.forEach((record, items) -> {
            body.append(record).append(":\n");
            for (String item : items) {
                body.append("  - ").append(item).append("\n");
            }
            body.append("\n");
        });

        for (AppUser recipient : generationService.getActiveRecipients()) {
            try {
                SimpleMailMessage msg = new SimpleMailMessage();
                msg.setFrom(mailFrom);
                msg.setTo(recipient.getEmail());
                msg.setSubject("[FleetDocs] Daily Compliance Summary");
                msg.setText(body.toString());
                mailSender.send(msg);
            } catch (Exception ex) {
                log.warn("Daily summary email failed for {}: {}", recipient.getEmail(), ex.getMessage());
            }
        }
    }

    private Map<UUID, String> loadActiveOwnerNames() {
        Map<UUID, String> map = new LinkedHashMap<>();
        for (Vehicle v : vehicleRepository.findAll()) {
            if (v.getDeletedAt() == null && v.isActive()) {
                map.put(v.getId(), VehicleNumberUtils.formatDisplay(v.getVehicleNumber()));
            }
        }
        for (Driver d : driverRepository.findAll()) {
            if (d.getDeletedAt() == null && d.isActive()) {
                map.put(d.getId(), d.getFullName());
            }
        }
        for (Company c : companyRepository.findAll()) {
            if (c.getDeletedAt() == null && c.isActive()) {
                map.put(c.getId(), c.getName());
            }
        }
        return map;
    }
}
