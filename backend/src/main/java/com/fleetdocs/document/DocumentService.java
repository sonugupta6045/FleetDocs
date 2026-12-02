package com.fleetdocs.document;

import com.fleetdocs.alert.AlertRepository;
import com.fleetdocs.audit.AuditService;
import com.fleetdocs.auth.PermissionService;
import com.fleetdocs.common.api.BusinessException;
import com.fleetdocs.common.api.FieldErrorItem;
import com.fleetdocs.company.Company;
import com.fleetdocs.company.CompanyRepository;
import com.fleetdocs.driver.Driver;
import com.fleetdocs.driver.DriverRepository;
import com.fleetdocs.storage.StorageService;
import com.fleetdocs.user.AppUser;
import com.fleetdocs.user.AppUserRepository;
import com.fleetdocs.vehicle.Vehicle;
import com.fleetdocs.vehicle.VehicleNumberUtils;
import com.fleetdocs.vehicle.VehicleRepository;
import java.io.IOException;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

@Service
public class DocumentService {

    private final DocumentRepository documentRepository;
    private final DocumentVersionRepository versionRepository;
    private final DocumentTypeRepository documentTypeRepository;
    private final VehicleRepository vehicleRepository;
    private final DriverRepository driverRepository;
    private final CompanyRepository companyRepository;
    private final StorageService storageService;
    private final DocumentStatusCalculator statusCalculator;
    private final AlertRepository alertRepository;
    private final AppUserRepository appUserRepository;
    private final AuditService auditService;
    private final PermissionService permissionService;
    private final Clock clock;

    public DocumentService(
            DocumentRepository documentRepository,
            DocumentVersionRepository versionRepository,
            DocumentTypeRepository documentTypeRepository,
            VehicleRepository vehicleRepository,
            DriverRepository driverRepository,
            CompanyRepository companyRepository,
            StorageService storageService,
            DocumentStatusCalculator statusCalculator,
            AlertRepository alertRepository,
            AppUserRepository appUserRepository,
            AuditService auditService,
            PermissionService permissionService,
            Clock clock) {
        this.documentRepository = documentRepository;
        this.versionRepository = versionRepository;
        this.documentTypeRepository = documentTypeRepository;
        this.vehicleRepository = vehicleRepository;
        this.driverRepository = driverRepository;
        this.companyRepository = companyRepository;
        this.storageService = storageService;
        this.statusCalculator = statusCalculator;
        this.alertRepository = alertRepository;
        this.appUserRepository = appUserRepository;
        this.auditService = auditService;
        this.permissionService = permissionService;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public List<DocumentDto> listByOwner(
            OwnerCategory section, UUID ownerId, Authentication authentication) {
        if (!permissionService.canManageRecords(authentication)) {
            throw new AccessDeniedException("Permission denied");
        }
        String ownerLabel = resolveOwnerLabel(section, ownerId);
        List<Document> docs = documentRepository.findByOwner(section.name(), ownerId);
        return docs.stream()
                .map(doc -> toDto(doc, ownerLabel, List.of()))
                .toList();
    }

    @Transactional(readOnly = true)
    public DocumentDto get(UUID id, Authentication authentication) {
        if (!permissionService.canManageRecords(authentication)) {
            throw new AccessDeniedException("Permission denied");
        }
        Document doc =
                documentRepository
                        .findByIdAndDeletedAtIsNull(id)
                        .orElseThrow(
                                () ->
                                        new BusinessException(
                                                HttpStatus.NOT_FOUND, "DOCUMENT_NOT_FOUND", "Document not found"));
        String ownerLabel = resolveOwnerLabel(doc.getOwnerCategory(), doc.getOwnerId());
        List<DocumentVersionDto> versions = enrichVersions(doc, versionRepository.findByDocumentIdOrderByVersionNumberDesc(doc.getId()));
        return toDto(doc, ownerLabel, versions);
    }

    @Transactional(readOnly = true)
    public List<DocumentVersionDto> listVersions(UUID documentId, Authentication authentication) {
        if (!permissionService.canManageRecords(authentication)) {
            throw new AccessDeniedException("Permission denied");
        }
        Document doc =
                documentRepository
                        .findByIdAndDeletedAtIsNull(documentId)
                        .orElseThrow(
                                () ->
                                        new BusinessException(
                                                HttpStatus.NOT_FOUND, "DOCUMENT_NOT_FOUND", "Document not found"));
        resolveOwnerLabel(doc.getOwnerCategory(), doc.getOwnerId());
        return enrichVersions(doc, versionRepository.findByDocumentIdOrderByVersionNumberDesc(doc.getId()));
    }

    @Transactional
    public DocumentDto renew(
            UUID documentId,
            DocumentRenewalRequest request,
            MultipartFile file,
            Authentication authentication) {
        if (!permissionService.canManageRecords(authentication)) {
            throw new AccessDeniedException("Permission denied");
        }
        Document doc =
                documentRepository
                        .findByIdAndDeletedAtIsNull(documentId)
                        .orElseThrow(
                                () ->
                                        new BusinessException(
                                                HttpStatus.NOT_FOUND, "DOCUMENT_NOT_FOUND", "Document not found"));
        String ownerLabel = resolveOwnerLabel(doc.getOwnerCategory(), doc.getOwnerId());

        DocumentVersion oldVersion =
                versionRepository
                        .findByDocumentIdAndIsCurrentTrue(doc.getId())
                        .orElseThrow(
                                () ->
                                        new BusinessException(
                                                HttpStatus.NOT_FOUND,
                                                "VERSION_NOT_FOUND",
                                                "Current document version not found"));

        boolean effectiveNoExpiry =
                request.noExpiry() != null ? request.noExpiry() : doc.isNoExpiry();
        if (doc.getDocumentType().isNoExpiry()) {
            effectiveNoExpiry = true;
        }
        LocalDate effectiveExpiry = effectiveNoExpiry ? null : request.expiryDate();

        statusCalculator.validateDateRange(request.issueDate(), effectiveExpiry);
        boolean pastExpiryWarning = statusCalculator.isPastExpiry(effectiveExpiry, effectiveNoExpiry);

        Instant now = clock.instant();
        UUID newVersionId = UUID.randomUUID();
        String fileKey = null;
        String originalFileName = null;
        String contentType = null;
        Long fileSizeBytes = null;
        String sha256Hash = null;

        if (file != null && !file.isEmpty()) {
            byte[] bytes;
            try {
                bytes = file.getBytes();
            } catch (IOException ex) {
                throw new IllegalStateException("Failed to read uploaded file", ex);
            }
            contentType = FileMagicByteValidator.detectAndValidate(bytes, file.getSize());
            sha256Hash = Sha256Utils.sha256Hex(bytes);

            if (!Boolean.TRUE.equals(request.allowDuplicate())) {
                List<DocumentVersion> duplicates =
                        versionRepository.findDuplicateOnOwner(
                                doc.getOwnerCategory().name(), doc.getOwnerId(), sha256Hash);
                if (!duplicates.isEmpty()) {
                    DocumentVersion existing = duplicates.get(0);
                    throw new BusinessException(
                            HttpStatus.CONFLICT,
                            "DUPLICATE_FILE",
                            "This file is already uploaded on this record",
                            List.of(
                                    new FieldErrorItem(
                                            "existingDocumentId", existing.getDocumentId().toString()),
                                    new FieldErrorItem("existingVersionId", existing.getId().toString())));
                }
            }

            fileKey = storageService.store(doc.getId(), newVersionId, bytes, contentType);
            originalFileName = sanitizeOriginalName(file.getOriginalFilename(), contentType);
            fileSizeBytes = (long) bytes.length;
        }

        DocumentVersionDto beforeVersionDto = DocumentVersionDto.from(oldVersion);

        // Supersede old version & cancel its PENDING alerts in the same transaction
        oldVersion.markSuperseded(now);
        versionRepository.save(oldVersion);
        alertRepository.cancelPendingByDocumentVersionId(oldVersion.getId());

        // Compute renewal gap in days if previous version expired before renewal
        Integer gapDays = null;
        if (oldVersion.getExpiryDate() != null) {
            LocalDate renewalRef =
                    request.issueDate() != null
                            ? request.issueDate()
                            : LocalDate.now(clock.withZone(StatusCalculator.IST));
            long gap = ChronoUnit.DAYS.between(oldVersion.getExpiryDate(), renewalRef);
            if (gap > 0) {
                gapDays = (int) gap;
            }
        }

        doc.updateNoExpiry(effectiveNoExpiry, now);
        documentRepository.save(doc);

        DocumentVersion newVersion =
                new DocumentVersion(
                        newVersionId,
                        doc.getId(),
                        oldVersion.getVersionNumber() + 1,
                        trimToNull(request.docNumber()),
                        request.issueDate(),
                        effectiveExpiry,
                        fileKey,
                        originalFileName,
                        contentType,
                        fileSizeBytes,
                        sha256Hash,
                        true,
                        trimToNull(request.notes()),
                        currentUserId(authentication),
                        now);
        newVersion.setRenewalGapDays(gapDays);
        versionRepository.save(newVersion);

        List<DocumentVersionDto> versions =
                enrichVersions(doc, versionRepository.findByDocumentIdOrderByVersionNumberDesc(doc.getId()));
        DocumentDto result = toDto(doc, ownerLabel, versions);
        auditService.record(
                "RENEW", "DOCUMENT", doc.getId(), beforeVersionDto, result.currentVersion());
        return result;
    }

    @Transactional
    public DocumentDto create(
            DocumentCreateRequest request, MultipartFile file, Authentication authentication) {
        if (!permissionService.canManageRecords(authentication)) {
            throw new AccessDeniedException("Permission denied");
        }

        String ownerLabel = resolveOwnerLabel(request.section(), request.ownerId());
        DocumentType docType =
                documentTypeRepository
                        .findByIdAndIsActiveTrue(request.documentTypeId())
                        .orElseThrow(
                                () ->
                                        new BusinessException(
                                                HttpStatus.BAD_REQUEST,
                                                "DOCUMENT_TYPE_NOT_FOUND",
                                                "Document type not found or inactive"));

        if (docType.getOwnerCategory() != request.section()) {
            throw new BusinessException(
                    HttpStatus.BAD_REQUEST,
                    "VALIDATION_ERROR",
                    "Document type does not match the selected section");
        }

        boolean effectiveNoExpiry = Boolean.TRUE.equals(request.noExpiry()) || docType.isNoExpiry();
        LocalDate effectiveExpiry = effectiveNoExpiry ? null : request.expiryDate();

        statusCalculator.validateDateRange(request.issueDate(), effectiveExpiry);
        boolean pastExpiryWarning = statusCalculator.isPastExpiry(effectiveExpiry, effectiveNoExpiry);

        UUID documentId = UUID.randomUUID();
        UUID versionId = UUID.randomUUID();
        Instant now = clock.instant();

        String fileKey = null;
        String originalFileName = null;
        String contentType = null;
        Long fileSizeBytes = null;
        String sha256Hash = null;

        if (file != null && !file.isEmpty()) {
            byte[] bytes;
            try {
                bytes = file.getBytes();
            } catch (IOException ex) {
                throw new IllegalStateException("Failed to read uploaded file", ex);
            }
            contentType = FileMagicByteValidator.detectAndValidate(bytes, file.getSize());
            sha256Hash = Sha256Utils.sha256Hex(bytes);

            if (!Boolean.TRUE.equals(request.allowDuplicate())) {
                List<DocumentVersion> duplicates =
                        versionRepository.findDuplicateOnOwner(
                                request.section().name(), request.ownerId(), sha256Hash);
                if (!duplicates.isEmpty()) {
                    DocumentVersion existing = duplicates.get(0);
                    throw new BusinessException(
                            HttpStatus.CONFLICT,
                            "DUPLICATE_FILE",
                            "This file is already uploaded on this record",
                            List.of(
                                    new FieldErrorItem(
                                            "existingDocumentId", existing.getDocumentId().toString()),
                                    new FieldErrorItem("existingVersionId", existing.getId().toString())));
                }
            }

            fileKey = storageService.store(documentId, versionId, bytes, contentType);
            originalFileName = sanitizeOriginalName(file.getOriginalFilename(), contentType);
            fileSizeBytes = (long) bytes.length;
        }

        UUID vehicleId = request.section() == OwnerCategory.VEHICLE ? request.ownerId() : null;
        UUID driverId = request.section() == OwnerCategory.DRIVER ? request.ownerId() : null;
        UUID companyId = request.section() == OwnerCategory.COMPANY ? request.ownerId() : null;

        Document document =
                new Document(
                        documentId,
                        docType,
                        vehicleId,
                        driverId,
                        companyId,
                        trimToNull(request.label()),
                        effectiveNoExpiry,
                        now);
        documentRepository.save(document);

        UUID actorId = currentUserId(authentication);
        DocumentVersion version =
                new DocumentVersion(
                        versionId,
                        documentId,
                        1,
                        trimToNull(request.docNumber()),
                        request.issueDate(),
                        effectiveExpiry,
                        fileKey,
                        originalFileName,
                        contentType,
                        fileSizeBytes,
                        sha256Hash,
                        true,
                        trimToNull(request.notes()),
                        actorId,
                        now);
        versionRepository.save(version);

        DocumentVersionDto versionDto = DocumentVersionDto.from(version);
        DocumentStatusCalculator.StatusResult statusResult =
                statusCalculator.compute(effectiveNoExpiry, effectiveExpiry);
        DocumentDto result =
                new DocumentDto(
                        document.getId(),
                        request.section(),
                        request.ownerId(),
                        ownerLabel,
                        docType.getId(),
                        docType.getName(),
                        document.getLabel(),
                        effectiveNoExpiry,
                        statusResult.status(),
                        statusResult.daysLeft(),
                        pastExpiryWarning,
                        versionDto,
                        List.of(versionDto),
                        document.getCreatedAt(),
                        document.getUpdatedAt());

        auditService.record("CREATE", "DOCUMENT", document.getId(), null, result);
        return result;
    }

    @Transactional(readOnly = true)
    public FileDownloadResult getVersionFile(
            UUID documentId, UUID versionId, Authentication authentication) {
        if (!permissionService.canManageRecords(authentication)) {
            throw new AccessDeniedException("Permission denied");
        }
        Document doc =
                documentRepository
                        .findByIdAndDeletedAtIsNull(documentId)
                        .orElseThrow(
                                () ->
                                        new BusinessException(
                                                HttpStatus.NOT_FOUND, "DOCUMENT_NOT_FOUND", "Document not found"));
        // Verify the owner record is still non-deleted
        resolveOwnerLabel(doc.getOwnerCategory(), doc.getOwnerId());

        DocumentVersion version =
                versionRepository
                        .findByIdAndDocumentId(versionId, documentId)
                        .orElseThrow(
                                () ->
                                        new BusinessException(
                                                HttpStatus.NOT_FOUND,
                                                "VERSION_NOT_FOUND",
                                                "Document version not found"));

        if (version.getFileKey() == null || version.getFileKey().isBlank()) {
            throw new BusinessException(
                    HttpStatus.NOT_FOUND, "FILE_NOT_FOUND", "No file attached to this version");
        }

        Optional<String> signedUrl =
                storageService.getSignedUrl(
                        version.getFileKey(), version.getFileName(), version.getContentType());
        if (signedUrl.isPresent()) {
            return new FileDownloadResult(
                    null, signedUrl.get(), version.getContentType(), version.getFileName());
        }

        byte[] bytes = storageService.load(version.getFileKey());
        return new FileDownloadResult(bytes, null, version.getContentType(), version.getFileName());
    }

    private List<DocumentVersionDto> enrichVersions(Document doc, List<DocumentVersion> rawVersions) {
        List<UUID> userIds = rawVersions.stream()
                .map(DocumentVersion::getCreatedBy)
                .filter(java.util.Objects::nonNull)
                .distinct()
                .toList();
        Map<UUID, String> userNames = userIds.isEmpty()
                ? Map.of()
                : appUserRepository.findAllById(userIds).stream()
                        .collect(Collectors.toMap(AppUser::getId, AppUser::getFullName));

        Instant now = clock.instant();
        return rawVersions.stream()
                .map(v -> {
                    Instant evalTime = v.getSupersededAt() != null ? v.getSupersededAt() : now;
                    DocumentStatus statusAtTime = StatusCalculator.calculate(
                                    v.getExpiryDate(), doc.isNoExpiry(), true, evalTime, StatusCalculator.IST)
                            .status();
                    String uploaderName = v.getCreatedBy() != null ? userNames.get(v.getCreatedBy()) : null;
                    return DocumentVersionDto.from(v, uploaderName, statusAtTime);
                })
                .toList();
    }

    private DocumentDto toDto(
            Document doc, String ownerLabel, List<DocumentVersionDto> versions) {
        DocumentVersion current =
                versionRepository.findByDocumentIdAndIsCurrentTrue(doc.getId()).orElse(null);
        DocumentVersionDto currentDto = current != null ? DocumentVersionDto.from(current) : null;
        LocalDate expiryDate = current != null ? current.getExpiryDate() : null;
        DocumentStatusCalculator.StatusResult statusResult =
                statusCalculator.compute(doc.isNoExpiry(), expiryDate);
        boolean pastWarning = statusCalculator.isPastExpiry(expiryDate, doc.isNoExpiry());
        List<DocumentVersionDto> effectiveVersions =
                versions.isEmpty() && currentDto != null ? List.of(currentDto) : versions;

        return new DocumentDto(
                doc.getId(),
                doc.getOwnerCategory(),
                doc.getOwnerId(),
                ownerLabel,
                doc.getDocumentType().getId(),
                doc.getDocumentType().getName(),
                doc.getLabel(),
                doc.isNoExpiry(),
                statusResult.status(),
                statusResult.daysLeft(),
                pastWarning,
                currentDto,
                effectiveVersions,
                doc.getCreatedAt(),
                doc.getUpdatedAt());
    }

    private String resolveOwnerLabel(OwnerCategory section, UUID ownerId) {
        return switch (section) {
            case VEHICLE -> {
                Vehicle v =
                        vehicleRepository
                                .findByIdAndDeletedAtIsNull(ownerId)
                                .orElseThrow(
                                        () ->
                                                new BusinessException(
                                                        HttpStatus.NOT_FOUND,
                                                        "VEHICLE_NOT_FOUND",
                                                        "Vehicle not found"));
                yield VehicleNumberUtils.formatDisplay(v.getVehicleNumber());
            }
            case DRIVER -> {
                Driver d =
                        driverRepository
                                .findByIdAndDeletedAtIsNull(ownerId)
                                .orElseThrow(
                                        () ->
                                                new BusinessException(
                                                        HttpStatus.NOT_FOUND,
                                                        "DRIVER_NOT_FOUND",
                                                        "Driver not found"));
                yield d.getFullName();
            }
            case COMPANY -> {
                Company c =
                        companyRepository
                                .findByIdAndDeletedAtIsNull(ownerId)
                                .orElseThrow(
                                        () ->
                                                new BusinessException(
                                                        HttpStatus.NOT_FOUND,
                                                        "COMPANY_NOT_FOUND",
                                                        "Company not found"));
                yield c.getName();
            }
        };
    }

    private UUID currentUserId(Authentication authentication) {
        if (authentication != null && authentication.getPrincipal() instanceof AppUser user) {
            return user.getId();
        }
        return null;
    }

    private String trimToNull(String value) {
        if (value == null) return null;
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private String sanitizeOriginalName(String originalFilename, String contentType) {
        if (originalFilename == null || originalFilename.isBlank()) {
            return switch (contentType) {
                case "application/pdf" -> "document.pdf";
                case "image/png" -> "document.png";
                default -> "document.jpg";
            };
        }
        return originalFilename.replaceAll("[^a-zA-Z0-9._-]", "_");
    }

    public record FileDownloadResult(
            byte[] bytes, String signedUrl, String contentType, String fileName) {}
}
