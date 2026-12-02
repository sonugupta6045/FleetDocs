package com.fleetdocs.dashboard;

import com.fleetdocs.audit.AuditLog;
import com.fleetdocs.audit.AuditLogRepository;
import com.fleetdocs.auth.PermissionService;
import com.fleetdocs.company.Company;
import com.fleetdocs.company.CompanyRepository;
import com.fleetdocs.document.Document;
import com.fleetdocs.document.DocumentRepository;
import com.fleetdocs.document.DocumentStatus;
import com.fleetdocs.document.DocumentType;
import com.fleetdocs.document.DocumentTypeRepository;
import com.fleetdocs.document.DocumentVersion;
import com.fleetdocs.document.DocumentVersionRepository;
import com.fleetdocs.document.OwnerCategory;
import com.fleetdocs.document.StatusCalculator;
import com.fleetdocs.driver.Driver;
import com.fleetdocs.driver.DriverRepository;
import com.fleetdocs.user.AppUser;
import com.fleetdocs.user.AppUserRepository;
import com.fleetdocs.vehicle.Vehicle;
import com.fleetdocs.vehicle.VehicleNumberUtils;
import com.fleetdocs.vehicle.VehicleRepository;
import java.time.Clock;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class DashboardService {

    private final VehicleRepository vehicleRepository;
    private final DriverRepository driverRepository;
    private final CompanyRepository companyRepository;
    private final DocumentTypeRepository documentTypeRepository;
    private final DocumentRepository documentRepository;
    private final DocumentVersionRepository versionRepository;
    private final AuditLogRepository auditLogRepository;
    private final AppUserRepository appUserRepository;
    private final PermissionService permissionService;
    private final Clock clock;

    public DashboardService(
            VehicleRepository vehicleRepository,
            DriverRepository driverRepository,
            CompanyRepository companyRepository,
            DocumentTypeRepository documentTypeRepository,
            DocumentRepository documentRepository,
            DocumentVersionRepository versionRepository,
            AuditLogRepository auditLogRepository,
            AppUserRepository appUserRepository,
            PermissionService permissionService,
            Clock clock) {
        this.vehicleRepository = vehicleRepository;
        this.driverRepository = driverRepository;
        this.companyRepository = companyRepository;
        this.documentTypeRepository = documentTypeRepository;
        this.documentRepository = documentRepository;
        this.versionRepository = versionRepository;
        this.auditLogRepository = auditLogRepository;
        this.appUserRepository = appUserRepository;
        this.permissionService = permissionService;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public DashboardDto getDashboard(String sectionFilter, Authentication authentication) {
        if (!permissionService.canManageRecords(authentication)) {
            throw new AccessDeniedException("Permission denied");
        }

        OwnerCategory filterCategory = parseSection(sectionFilter);
        Instant now = clock.instant();

        Map<OwnerCategory, List<DocumentType>> typesByCategory = new HashMap<>();
        for (OwnerCategory cat : OwnerCategory.values()) {
            typesByCategory.put(
                    cat,
                    documentTypeRepository.findByOwnerCategoryAndIsActiveTrueOrderByIsSystemDescNameAsc(cat));
        }

        List<DocumentVersion> activeVersions = versionRepository.findByIsCurrentTrue();
        Map<UUID, DocumentVersion> currentVersionByDocId = new HashMap<>(activeVersions.size() * 2 + 16);
        for (DocumentVersion v : activeVersions) {
            currentVersionByDocId.putIfAbsent(v.getDocumentId(), v);
        }

        List<Document> activeDocs = documentRepository.findAllActiveWithType();
        Map<OwnerTypeKey, Document> docByOwnerAndType = new HashMap<>(activeDocs.size() * 2 + 16);
        for (Document doc : activeDocs) {
            docByOwnerAndType.putIfAbsent(
                    new OwnerTypeKey(doc.getOwnerId(), doc.getDocumentType().getId()), doc);
        }

        List<OwnerSlot> slots = new ArrayList<>();
        for (Vehicle v : vehicleRepository.findAll()) {
            if (v.getDeletedAt() == null && v.isActive()) {
                String sub = v.getVehicleType() + (v.getCapacityTons() != null ? ", " + v.getCapacityTons() + " T" : "");
                slots.add(new OwnerSlot(OwnerCategory.VEHICLE, v.getId(), VehicleNumberUtils.formatDisplay(v.getVehicleNumber()), sub));
            }
        }
        for (Driver d : driverRepository.findAll()) {
            if (d.getDeletedAt() == null && d.isActive()) {
                slots.add(new OwnerSlot(OwnerCategory.DRIVER, d.getId(), d.getFullName(), d.getPhone() != null ? d.getPhone() : "Driver"));
            }
        }
        for (Company c : companyRepository.findAll()) {
            if (c.getDeletedAt() == null && c.isActive()) {
                slots.add(new OwnerSlot(OwnerCategory.COMPANY, c.getId(), c.getName(), c.getGstNumber() != null ? c.getGstNumber() : "Company"));
            }
        }

        long expired = 0;
        long expiring = 0;
        long missing = 0;
        long valid = 0;
        List<DashboardDto.AttentionItem> attention = new ArrayList<>();

        for (OwnerSlot slot : slots) {
            if (filterCategory != null && slot.section() != filterCategory) {
                continue;
            }
            List<DocumentType> types = typesByCategory.getOrDefault(slot.section(), List.of());
            for (DocumentType dt : types) {
                Document doc = docByOwnerAndType.get(new OwnerTypeKey(slot.ownerId(), dt.getId()));
                DocumentVersion cur = doc != null ? currentVersionByDocId.get(doc.getId()) : null;
                boolean hasDoc = doc != null;
                boolean noExpiry = hasDoc ? doc.isNoExpiry() : dt.isNoExpiry();

                StatusCalculator.StatusResult statusRes =
                        StatusCalculator.calculate(
                                cur != null ? cur.getExpiryDate() : null,
                                noExpiry,
                                hasDoc,
                                now,
                                StatusCalculator.IST);

                switch (statusRes.status()) {
                    case EXPIRED -> expired++;
                    case EXPIRING -> expiring++;
                    case MISSING, MISSING_DATE -> missing++;
                    case VALID -> valid++;
                }

                if (statusRes.status() != DocumentStatus.VALID) {
                    attention.add(
                            new DashboardDto.AttentionItem(
                                    doc != null ? doc.getId() : null,
                                    slot.section(),
                                    slot.ownerId(),
                                    slot.ownerLabel(),
                                    slot.ownerSubLabel(),
                                    dt.getId(),
                                    dt.getName(),
                                    statusRes.status(),
                                    statusRes.daysLeft(),
                                    cur != null ? cur.getExpiryDate() : null));
                }
            }
        }

        attention.sort(
                Comparator.comparingInt((DashboardDto.AttentionItem item) -> urgencyRank(item.status()))
                        .thenComparing(
                                item -> item.daysLeft() != null ? item.daysLeft() : Long.MAX_VALUE)
                        .thenComparing(DashboardDto.AttentionItem::ownerLabel));

        return new DashboardDto(
                expired, expiring, missing, valid, expired + expiring + missing + valid, attention);
    }

    @Transactional(readOnly = true)
    public List<ActivityItemDto> recentActivity(Authentication authentication) {
        if (!permissionService.canManageRecords(authentication)) {
            throw new AccessDeniedException("Permission denied");
        }
        List<AuditLog> logs = auditLogRepository.findTop20ByOrderByCreatedAtDesc();
        List<UUID> actorIds = logs.stream()
                .map(AuditLog::getActorUserId)
                .filter(Objects::nonNull)
                .distinct()
                .toList();
        Map<UUID, String> actorNames = actorIds.isEmpty()
                ? Map.of()
                : appUserRepository.findAllById(actorIds).stream()
                        .collect(Collectors.toMap(AppUser::getId, AppUser::getFullName));

        return logs.stream()
                .map(log -> {
                    String actor = log.getActorUserId() != null
                            ? actorNames.getOrDefault(log.getActorUserId(), "System")
                            : "System";
                    return new ActivityItemDto(
                            log.getId(),
                            actor,
                            log.getAction(),
                            log.getEntityType(),
                            log.getEntityId(),
                            formatSummary(actor, log.getAction(), log.getEntityType()),
                            log.getCreatedAt());
                })
                .toList();
    }

    private OwnerCategory parseSection(String section) {
        if (section == null || section.isBlank() || "ALL".equalsIgnoreCase(section.trim())) {
            return null;
        }
        try {
            return OwnerCategory.valueOf(section.trim().toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException ex) {
            return null;
        }
    }

    private int urgencyRank(DocumentStatus status) {
        return switch (status) {
            case EXPIRED -> 0;
            case EXPIRING -> 1;
            case MISSING_DATE -> 2;
            case MISSING -> 3;
            case VALID -> 4;
        };
    }

    private String formatSummary(String actor, String action, String entityType) {
        String verb = switch (action.toUpperCase(Locale.ROOT)) {
            case "CREATE" -> "added";
            case "UPDATE" -> "updated";
            case "DELETE" -> "deleted";
            case "RESTORE" -> "restored";
            case "RENEW" -> "renewed";
            default -> action.toLowerCase(Locale.ROOT);
        };
        String noun = entityType.toLowerCase(Locale.ROOT).replace('_', ' ');
        return actor + " " + verb + " a " + noun;
    }

    private record OwnerSlot(
            OwnerCategory section, UUID ownerId, String ownerLabel, String ownerSubLabel) {}

    private record OwnerTypeKey(UUID ownerId, UUID documentTypeId) {}
}
