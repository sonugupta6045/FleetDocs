package com.fleetdocs.alert;

import com.fleetdocs.auth.PermissionService;
import com.fleetdocs.common.api.PageResponse;
import com.fleetdocs.company.Company;
import com.fleetdocs.company.CompanyRepository;
import com.fleetdocs.document.Document;
import com.fleetdocs.document.DocumentRepository;
import com.fleetdocs.document.DocumentVersion;
import com.fleetdocs.document.DocumentVersionRepository;
import com.fleetdocs.document.OwnerCategory;
import com.fleetdocs.driver.Driver;
import com.fleetdocs.driver.DriverRepository;
import com.fleetdocs.user.AppUser;
import com.fleetdocs.user.AppUserRepository;
import com.fleetdocs.vehicle.Vehicle;
import com.fleetdocs.vehicle.VehicleNumberUtils;
import com.fleetdocs.vehicle.VehicleRepository;
import java.time.Instant;
import java.time.LocalDate;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AlertQueryService {

    private final AlertRepository alertRepository;
    private final DocumentVersionRepository versionRepository;
    private final DocumentRepository documentRepository;
    private final VehicleRepository vehicleRepository;
    private final DriverRepository driverRepository;
    private final CompanyRepository companyRepository;
    private final AppUserRepository appUserRepository;
    private final SchedulerRunRepository schedulerRunRepository;
    private final PermissionService permissionService;

    public AlertQueryService(
            AlertRepository alertRepository,
            DocumentVersionRepository versionRepository,
            DocumentRepository documentRepository,
            VehicleRepository vehicleRepository,
            DriverRepository driverRepository,
            CompanyRepository companyRepository,
            AppUserRepository appUserRepository,
            SchedulerRunRepository schedulerRunRepository,
            PermissionService permissionService) {
        this.alertRepository = alertRepository;
        this.versionRepository = versionRepository;
        this.documentRepository = documentRepository;
        this.vehicleRepository = vehicleRepository;
        this.driverRepository = driverRepository;
        this.companyRepository = companyRepository;
        this.appUserRepository = appUserRepository;
        this.schedulerRunRepository = schedulerRunRepository;
        this.permissionService = permissionService;
    }

    @Transactional(readOnly = true)
    public PageResponse<AlertDto> listAlerts(
            String tab,
            String section,
            String status,
            LocalDate from,
            LocalDate to,
            String search,
            int page,
            int size,
            Authentication authentication) {
        if (!permissionService.canManageRecords(authentication)) {
            throw new AccessDeniedException("Permission denied");
        }

        List<Alert> all = alertRepository.findAll();
        Map<UUID, DocumentVersion> versionMap =
                versionRepository.findAll().stream()
                        .collect(Collectors.toMap(DocumentVersion::getId, v -> v));
        Map<UUID, Document> docMap =
                documentRepository.findAllActiveWithType().stream()
                        .collect(Collectors.toMap(Document::getId, d -> d));
        Map<UUID, AppUser> userMap =
                appUserRepository.findAll().stream()
                        .collect(Collectors.toMap(AppUser::getId, u -> u));
        Map<UUID, String> ownerNames = loadOwnerNames();

        String normTab = tab == null ? "upcoming" : tab.trim().toLowerCase(Locale.ROOT);
        String normStatus = status == null ? "ALL" : status.trim().toUpperCase(Locale.ROOT);
        String normSection = section == null ? "ALL" : section.trim().toUpperCase(Locale.ROOT);
        String normSearch = search == null ? "" : search.trim().toLowerCase(Locale.ROOT);
        Instant fromInst = from != null ? from.atStartOfDay(QuietHours.IST).toInstant() : null;
        Instant toInst = to != null ? to.plusDays(1).atStartOfDay(QuietHours.IST).toInstant() : null;

        List<AlertDto> filtered =
                all.stream()
                        .filter(
                                a -> {
                                    if ("upcoming".equals(normTab)) {
                                        return "PENDING".equals(a.getStatus());
                                    }
                                    if ("history".equals(normTab)) {
                                        return !"PENDING".equals(a.getStatus());
                                    }
                                    return true;
                                })
                        .filter(a -> "ALL".equals(normStatus) || a.getStatus().equals(normStatus))
                        .filter(a -> fromInst == null || !a.getScheduledFor().isBefore(fromInst))
                        .filter(a -> toInst == null || a.getScheduledFor().isBefore(toInst))
                        .map(
                                a -> {
                                    DocumentVersion ver = versionMap.get(a.getDocumentVersionId());
                                    Document doc = ver != null ? docMap.get(ver.getDocumentId()) : null;
                                    if (doc == null) return null;
                                    OwnerCategory cat = doc.getOwnerCategory();
                                    if (!"ALL".equals(normSection) && !cat.name().equals(normSection)) {
                                        return null;
                                    }
                                    String recLabel = ownerNames.getOrDefault(doc.getOwnerId(), "Record");
                                    String docName = doc.getDocumentType().getName();
                                    AppUser recipient =
                                            a.getRecipientUserId() != null
                                                    ? userMap.get(a.getRecipientUserId())
                                                    : null;
                                    if (!normSearch.isEmpty()
                                            && !recLabel.toLowerCase(Locale.ROOT).contains(normSearch)
                                            && !docName.toLowerCase(Locale.ROOT).contains(normSearch)) {
                                        return null;
                                    }
                                    return new AlertDto(
                                            a.getId(),
                                            doc.getId(),
                                            cat,
                                            doc.getOwnerId(),
                                            recLabel,
                                            docName,
                                            a.getTriggerType(),
                                            a.getChannel(),
                                            a.getStatus(),
                                            recipient != null ? recipient.getFullName() : "—",
                                            recipient != null ? recipient.getEmail() : "—",
                                            a.getScheduledFor(),
                                            a.getSentAt(),
                                            a.getRetryCount(),
                                            a.getErrorMessage(),
                                            a.getCreatedAt());
                                })
                        .filter(java.util.Objects::nonNull)
                        .sorted(Comparator.comparing(AlertDto::scheduledFor).reversed())
                        .toList();

        int safePage = Math.max(page, 0);
        int safeSize = Math.min(Math.max(size, 1), 100);
        int start = Math.min(safePage * safeSize, filtered.size());
        int end = Math.min(start + safeSize, filtered.size());
        return PageResponse.from(
                new PageImpl<>(filtered.subList(start, end), PageRequest.of(safePage, safeSize), filtered.size()));
    }

    @Transactional(readOnly = true)
    public SchedulerRunDto getLastRun(Authentication authentication) {
        if (!permissionService.canManageRecords(authentication)) {
            throw new AccessDeniedException("Permission denied");
        }
        return schedulerRunRepository
                .findFirstByOrderByStartedAtDesc()
                .map(SchedulerRunDto::from)
                .orElse(null);
    }

    private Map<UUID, String> loadOwnerNames() {
        Map<UUID, String> map = new HashMap<>();
        for (Vehicle v : vehicleRepository.findAll()) {
            map.put(v.getId(), VehicleNumberUtils.formatDisplay(v.getVehicleNumber()));
        }
        for (Driver d : driverRepository.findAll()) {
            map.put(d.getId(), d.getFullName());
        }
        for (Company c : companyRepository.findAll()) {
            map.put(c.getId(), c.getName());
        }
        return map;
    }
}
