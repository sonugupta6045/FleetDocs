package com.fleetdocs.driver;

import com.fleetdocs.audit.AuditService;
import com.fleetdocs.auth.PermissionService;
import com.fleetdocs.common.api.BusinessException;
import com.fleetdocs.common.api.PageResponse;
import com.fleetdocs.common.validation.IndianContactValidator;
import com.fleetdocs.document.OwnerCategory;
import com.fleetdocs.document.OwnerDocumentSummary;
import com.fleetdocs.document.OwnerDocumentSummaryService;
import java.time.Clock;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class DriverService {

    private static final Set<String> ALLOWED_SORT_FIELDS =
            Set.of("fullName", "phone", "createdAt", "updatedAt");

    private final DriverRepository driverRepository;
    private final AuditService auditService;
    private final PermissionService permissionService;
    private final OwnerDocumentSummaryService documentSummaryService;
    private final Clock clock;

    public DriverService(
            DriverRepository driverRepository,
            AuditService auditService,
            PermissionService permissionService,
            OwnerDocumentSummaryService documentSummaryService,
            Clock clock) {
        this.driverRepository = driverRepository;
        this.auditService = auditService;
        this.permissionService = permissionService;
        this.documentSummaryService = documentSummaryService;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public PageResponse<DriverDto> list(
            String search,
            String status,
            int page,
            int size,
            String sortBy,
            String sortDir,
            Authentication authentication) {
        if (!permissionService.canManageRecords(authentication)) {
            throw new AccessDeniedException("Permission denied");
        }
        String normalizedStatus = normalizeStatus(status);
        if ("DELETED".equals(normalizedStatus) && !permissionService.canRestoreRecords(authentication)) {
            throw new AccessDeniedException("Only admins can view deleted drivers");
        }

        String safeSearch = search == null ? "" : search.trim();
        String sortField = ALLOWED_SORT_FIELDS.contains(sortBy) ? sortBy : "createdAt";
        Sort.Direction direction =
                "asc".equalsIgnoreCase(sortDir) ? Sort.Direction.ASC : Sort.Direction.DESC;
        Pageable pageable =
                PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100), Sort.by(direction, sortField));

        Page<Driver> entityPage = driverRepository.search(safeSearch, normalizedStatus, pageable);
        List<UUID> ids = entityPage.getContent().stream().map(Driver::getId).toList();
        Map<UUID, OwnerDocumentSummary> summaries =
                documentSummaryService.summarizeForOwners(OwnerCategory.DRIVER, ids);
        Page<DriverDto> result = entityPage.map(d -> DriverDto.from(d, summaries.get(d.getId())));
        return PageResponse.from(result);
    }

    @Transactional(readOnly = true)
    public DriverDto get(UUID id, Authentication authentication) {
        if (!permissionService.canManageRecords(authentication)) {
            throw new AccessDeniedException("Permission denied");
        }
        Driver driver =
                driverRepository
                        .findByIdAndDeletedAtIsNull(id)
                        .orElseThrow(
                                () ->
                                        new BusinessException(
                                                HttpStatus.NOT_FOUND, "DRIVER_NOT_FOUND", "Driver not found"));
        OwnerDocumentSummary summary =
                documentSummaryService.summarizeForOwner(OwnerCategory.DRIVER, driver.getId());
        return DriverDto.from(driver, summary);
    }

    @Transactional
    public DriverDto create(DriverRequest request, Authentication authentication) {
        if (!permissionService.canManageRecords(authentication)) {
            throw new AccessDeniedException("Permission denied");
        }
        String normalizedPhone = IndianContactValidator.normalizePhone(request.phone());
        boolean isActive = request.isActive() == null || request.isActive();

        Driver driver =
                new Driver(
                        UUID.randomUUID(),
                        request.fullName().trim(),
                        normalizedPhone,
                        trimToNull(request.licenseNumber()),
                        trimToNull(request.address()),
                        isActive,
                        clock.instant());

        Driver saved = driverRepository.save(driver);
        DriverDto afterDto = DriverDto.from(saved);
        auditService.record("CREATE", "DRIVER", saved.getId(), null, afterDto);
        return afterDto;
    }

    @Transactional
    public DriverDto update(UUID id, DriverRequest request, Authentication authentication) {
        if (!permissionService.canManageRecords(authentication)) {
            throw new AccessDeniedException("Permission denied");
        }
        Driver driver =
                driverRepository
                        .findByIdAndDeletedAtIsNull(id)
                        .orElseThrow(
                                () ->
                                        new BusinessException(
                                                HttpStatus.NOT_FOUND, "DRIVER_NOT_FOUND", "Driver not found"));

        DriverDto beforeDto = DriverDto.from(driver);
        String normalizedPhone = IndianContactValidator.normalizePhone(request.phone());
        boolean isActive = request.isActive() == null ? driver.isActive() : request.isActive();

        driver.update(
                request.fullName().trim(),
                normalizedPhone,
                trimToNull(request.licenseNumber()),
                trimToNull(request.address()),
                isActive,
                clock.instant());

        Driver saved = driverRepository.save(driver);
        DriverDto afterDto = DriverDto.from(saved);
        auditService.record("UPDATE", "DRIVER", saved.getId(), beforeDto, afterDto);
        return afterDto;
    }

    @Transactional
    public void softDelete(UUID id, Authentication authentication) {
        if (!permissionService.canManageRecords(authentication)) {
            throw new AccessDeniedException("Permission denied");
        }
        Driver driver =
                driverRepository
                        .findByIdAndDeletedAtIsNull(id)
                        .orElseThrow(
                                () ->
                                        new BusinessException(
                                                HttpStatus.NOT_FOUND, "DRIVER_NOT_FOUND", "Driver not found"));

        DriverDto beforeDto = DriverDto.from(driver);
        driver.softDelete(clock.instant());
        Driver saved = driverRepository.save(driver);
        auditService.record("DELETE", "DRIVER", saved.getId(), beforeDto, DriverDto.from(saved));
    }

    @Transactional
    public DriverDto restore(UUID id, Authentication authentication) {
        if (!permissionService.canRestoreRecords(authentication)) {
            throw new AccessDeniedException("Only admins can restore deleted drivers");
        }
        Driver driver =
                driverRepository
                        .findById(id)
                        .orElseThrow(
                                () ->
                                        new BusinessException(
                                                HttpStatus.NOT_FOUND, "DRIVER_NOT_FOUND", "Driver not found"));
        if (driver.getDeletedAt() == null) {
            return DriverDto.from(driver);
        }

        DriverDto beforeDto = DriverDto.from(driver);
        driver.restore(clock.instant());
        Driver saved = driverRepository.save(driver);
        DriverDto afterDto = DriverDto.from(saved);
        auditService.record("RESTORE", "DRIVER", saved.getId(), beforeDto, afterDto);
        return afterDto;
    }

    private String normalizeStatus(String status) {
        if (status == null || status.isBlank()) {
            return "ALL";
        }
        String upper = status.trim().toUpperCase(Locale.ROOT);
        return switch (upper) {
            case "ACTIVE", "INACTIVE", "DELETED", "ALL" -> upper;
            default -> "ALL";
        };
    }

    private String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
