package com.fleetdocs.alert;

import com.fleetdocs.document.Document;
import com.fleetdocs.document.DocumentRepository;
import com.fleetdocs.document.DocumentVersion;
import com.fleetdocs.document.DocumentVersionRepository;
import com.fleetdocs.user.AppUser;
import com.fleetdocs.user.AppUserRepository;
import com.fleetdocs.user.Role;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AlertDispatcherService {

    private static final Logger log = LoggerFactory.getLogger(AlertDispatcherService.class);
    private static final DateTimeFormatter DATE_FMT =
            DateTimeFormatter.ofPattern("dd MMM yyyy").withZone(QuietHours.IST);

    private final AlertRepository alertRepository;
    private final NotificationRepository notificationRepository;
    private final DocumentVersionRepository versionRepository;
    private final DocumentRepository documentRepository;
    private final AppUserRepository appUserRepository;
    private final JavaMailSender mailSender;
    private final Clock clock;
    private final String mailFrom;

    public AlertDispatcherService(
            AlertRepository alertRepository,
            NotificationRepository notificationRepository,
            DocumentVersionRepository versionRepository,
            DocumentRepository documentRepository,
            AppUserRepository appUserRepository,
            JavaMailSender mailSender,
            Clock clock,
            @Value("${spring.mail.from:alerts@fleetdocs.in}") String mailFrom) {
        this.alertRepository = alertRepository;
        this.notificationRepository = notificationRepository;
        this.versionRepository = versionRepository;
        this.documentRepository = documentRepository;
        this.appUserRepository = appUserRepository;
        this.mailSender = mailSender;
        this.clock = clock;
        this.mailFrom = mailFrom;
    }

    @Transactional
    public int dispatchInAppAlerts() {
        Instant now = clock.instant();
        List<Alert> pending = alertRepository.findReadyPendingByChannel("IN_APP", now);
        if (pending.isEmpty()) {
            return 0;
        }

        Map<UUID, DocumentVersion> versionMap = loadVersionMap(pending);
        Map<UUID, Document> docMap = loadDocumentMap(versionMap);
        int sent = 0;

        for (Alert alert : pending) {
            if (alert.getRecipientUserId() == null) {
                continue;
            }
            DocumentVersion version = versionMap.get(alert.getDocumentVersionId());
            Document doc = version != null ? docMap.get(version.getDocumentId()) : null;
            String docName = doc != null ? doc.getDocumentType().getName() : "Compliance Document";
            String expiryText =
                    version != null && version.getExpiryDate() != null
                            ? DATE_FMT.format(
                                    version.getExpiryDate().atStartOfDay(QuietHours.IST).toInstant())
                            : "N/A";

            String title = formatTriggerTitle(docName, alert.getTriggerType());
            String message =
                    docName
                            + " ("
                            + alert.getTriggerType()
                            + ") — Expiry: "
                            + expiryText;
            String link = doc != null ? "/documents/" + doc.getId() : "/alerts";

            notificationRepository.save(
                    new Notification(
                            UUID.randomUUID(),
                            alert.getRecipientUserId(),
                            title,
                            message,
                            link,
                            now));
            alert.markSent(now);
            alertRepository.save(alert);
            sent++;
        }
        return sent;
    }

    @Transactional
    public int dispatchEmailAlerts() {
        Instant now = clock.instant();
        List<Alert> pending = alertRepository.findReadyPendingByChannel("EMAIL", now);
        if (pending.isEmpty()) {
            return 0;
        }

        if (!QuietHours.isAllowed(now, QuietHours.IST)) {
            Instant nextWindow = QuietHours.nextAllowedWindow(now, QuietHours.IST);
            for (Alert alert : pending) {
                alert.reschedule(nextWindow);
                alertRepository.save(alert);
            }
            return 0;
        }

        Map<UUID, DocumentVersion> versionMap = loadVersionMap(pending);
        Map<UUID, Document> docMap = loadDocumentMap(versionMap);
        Map<UUID, AppUser> userMap =
                appUserRepository.findAll().stream()
                        .collect(Collectors.toMap(AppUser::getId, u -> u));
        List<AppUser> admins =
                userMap.values().stream()
                        .filter(u -> u.isActive() && u.getRole() == Role.ADMIN)
                        .toList();

        int sent = 0;
        for (Alert alert : pending) {
            AppUser recipient =
                    alert.getRecipientUserId() != null
                            ? userMap.get(alert.getRecipientUserId())
                            : null;
            if (recipient == null || !recipient.isActive()) {
                continue;
            }
            DocumentVersion version = versionMap.get(alert.getDocumentVersionId());
            Document doc = version != null ? docMap.get(version.getDocumentId()) : null;
            String docName = doc != null ? doc.getDocumentType().getName() : "Document";

            try {
                SimpleMailMessage msg = new SimpleMailMessage();
                msg.setFrom(mailFrom);
                msg.setTo(recipient.getEmail());
                msg.setSubject("[FleetDocs] " + formatTriggerTitle(docName, alert.getTriggerType()));
                msg.setText(
                        "Hello "
                                + recipient.getFullName()
                                + ",\n\nCompliance reminder for "
                                + docName
                                + " ("
                                + alert.getTriggerType()
                                + ").\nExpiry date: "
                                + (version != null ? version.getExpiryDate() : "N/A")
                                + "\n\nPlease review in FleetDocs.");
                mailSender.send(msg);
                alert.markSent(now);
                alertRepository.save(alert);
                sent++;
            } catch (Exception ex) {
                log.warn("Email send failed for alert {}: {}", alert.getId(), ex.getMessage());
                long backoffMinutes = (alert.getRetryCount() + 1L) * 5L;
                alert.recordRetryOrFail(
                        ex.getMessage(), now, now.plus(Duration.ofMinutes(backoffMinutes)));
                alertRepository.save(alert);

                if ("FAILED".equals(alert.getStatus())) {
                    for (AppUser admin : admins) {
                        notificationRepository.save(
                                new Notification(
                                        UUID.randomUUID(),
                                        admin.getId(),
                                        "Email delivery failed",
                                        "Failed after 3 retries sending "
                                                + alert.getTriggerType()
                                                + " alert to "
                                                + recipient.getEmail(),
                                        "/alerts",
                                        now));
                    }
                }
            }
        }
        return sent;
    }

    private Map<UUID, DocumentVersion> loadVersionMap(List<Alert> alerts) {
        List<UUID> ids = alerts.stream().map(Alert::getDocumentVersionId).distinct().toList();
        return versionRepository.findAllById(ids).stream()
                .collect(Collectors.toMap(DocumentVersion::getId, v -> v));
    }

    private Map<UUID, Document> loadDocumentMap(Map<UUID, DocumentVersion> versionMap) {
        List<UUID> docIds =
                versionMap.values().stream().map(DocumentVersion::getDocumentId).distinct().toList();
        return documentRepository.findAllById(docIds).stream()
                .collect(Collectors.toMap(Document::getId, d -> d));
    }

    private String formatTriggerTitle(String docName, String triggerType) {
        if ("DUE".equals(triggerType)) {
            return docName + " expires today";
        }
        if (triggerType.startsWith("OVERDUE")) {
            return docName + " is overdue";
        }
        if (triggerType.startsWith("D")) {
            return docName + " expires in " + triggerType.substring(1) + " days";
        }
        return docName + " compliance alert";
    }
}
