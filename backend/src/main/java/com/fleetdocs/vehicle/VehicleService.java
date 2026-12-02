package com.fleetdocs.vehicle;

import com.fleetdocs.audit.AuditService;
import com.fleetdocs.auth.PermissionService;
import com.fleetdocs.common.api.BusinessException;
import com.fleetdocs.common.api.FieldErrorItem;
import com.fleetdocs.common.api.PageResponse;
import com.fleetdocs.document.OwnerCategory;
import com.fleetdocs.document.OwnerDocumentSummary;
import com.fleetdocs.document.OwnerDocumentSummaryService;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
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
public class VehicleService {

    private static final Set<String> ALLOWED_SORT_FIELDS =
            Set.of("vehicleNumber", "vehicleType", "capacityTons", "createdAt", "updatedAt");

    private final VehicleRepository vehicleRepository;
    private final AuditService auditService;
    private final PermissionService permissionService;
    private final OwnerDocumentSummaryService documentSummaryService;
    private final Clock clock;

    public VehicleService(
            VehicleRepository vehicleRepository,
            AuditService auditService,
            PermissionService permissionService,
            OwnerDocumentSummaryService documentSummaryService,
            Clock clock) {
        this.vehicleRepository = vehicleRepository;
        this.auditService = auditService;
        this.permissionService = permissionService;
        this.documentSummaryService = documentSummaryService;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public PageResponse<VehicleDto> list(
            String search,
            String status,
            String vehicleType,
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
            throw new AccessDeniedException("Only admins can view deleted vehicles");
        }

        String safeSearch = search == null ? "" : search.trim().replaceAll("[\\s-]+", "");
        String safeType = vehicleType == null ? "" : vehicleType.trim();
        String sortField = ALLOWED_SORT_FIELDS.contains(sortBy) ? sortBy : "createdAt";
        Sort.Direction direction =
                "asc".equalsIgnoreCase(sortDir) ? Sort.Direction.ASC : Sort.Direction.DESC;
        Pageable pageable = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100), Sort.by(direction, sortField));

        Page<Vehicle> entityPage =
                vehicleRepository.search(safeSearch, normalizedStatus, safeType, pageable);
        List<UUID> ids = entityPage.getContent().stream().map(Vehicle::getId).toList();
        Map<UUID, OwnerDocumentSummary> summaries =
                documentSummaryService.summarizeForOwners(OwnerCategory.VEHICLE, ids);
        Page<VehicleDto> result = entityPage.map(v -> VehicleDto.from(v, summaries.get(v.getId())));
        return PageResponse.from(result);
    }

    @Transactional(readOnly = true)
    public VehicleDto get(UUID id, Authentication authentication) {
        if (!permissionService.canManageRecords(authentication)) {
            throw new AccessDeniedException("Permission denied");
        }
        Vehicle vehicle =
                vehicleRepository
                        .findByIdAndDeletedAtIsNull(id)
                        .orElseThrow(
                                () ->
                                        new BusinessException(
                                                HttpStatus.NOT_FOUND, "VEHICLE_NOT_FOUND", "Vehicle not found"));
        OwnerDocumentSummary summary =
                documentSummaryService.summarizeForOwner(OwnerCategory.VEHICLE, vehicle.getId());
        return VehicleDto.from(vehicle, summary);
    }

    @Transactional
    public VehicleDto create(VehicleRequest request, Authentication authentication) {
        if (!permissionService.canManageRecords(authentication)) {
            throw new AccessDeniedException("Permission denied");
        }
        String normalizedNumber = VehicleNumberUtils.normalize(request.vehicleNumber());
        if (normalizedNumber.isBlank()) {
            throw new BusinessException(
                    HttpStatus.BAD_REQUEST,
                    "VALIDATION_ERROR",
                    "Vehicle number is required",
                    List.of(new FieldErrorItem("vehicleNumber", "Vehicle number is required")));
        }
        if (vehicleRepository.existsByVehicleNumberAndDeletedAtIsNull(normalizedNumber)) {
            throw new BusinessException(
                    HttpStatus.CONFLICT,
                    "VEHICLE_EXISTS",
                    "This vehicle already exists in your fleet registry",
                    List.of(
                            new FieldErrorItem(
                                    "vehicleNumber", "This vehicle already exists in your fleet registry")));
        }

        String vehicleType = request.vehicleType().trim();
        BigDecimal capacityTons =
                CapacityConverter.toTons(vehicleType, request.capacity(), request.capacityUnit());
        boolean isActive = request.isActive() == null || request.isActive();
        Instant now = clock.instant();

        Vehicle vehicle =
                new Vehicle(
                        UUID.randomUUID(),
                        normalizedNumber,
                        vehicleType,
                        capacityTons,
                        trimToNull(request.makeModel()),
                        request.year(),
                        isActive,
                        now);

        Vehicle saved = vehicleRepository.save(vehicle);
        VehicleDto afterDto = VehicleDto.from(saved);
        auditService.record("CREATE", "VEHICLE", saved.getId(), null, afterDto);
        return afterDto;
    }

    @Transactional
    public VehicleDto update(UUID id, VehicleRequest request, Authentication authentication) {
        if (!permissionService.canManageRecords(authentication)) {
            throw new AccessDeniedException("Permission denied");
        }
        Vehicle vehicle =
                vehicleRepository
                        .findByIdAndDeletedAtIsNull(id)
                        .orElseThrow(
                                () ->
                                        new BusinessException(
                                                HttpStatus.NOT_FOUND, "VEHICLE_NOT_FOUND", "Vehicle not found"));

        String normalizedNumber = VehicleNumberUtils.normalize(request.vehicleNumber());
        if (normalizedNumber.isBlank()) {
            throw new BusinessException(
                    HttpStatus.BAD_REQUEST,
                    "VALIDATION_ERROR",
                    "Vehicle number is required",
                    List.of(new FieldErrorItem("vehicleNumber", "Vehicle number is required")));
        }
        if (vehicleRepository.existsByVehicleNumberAndDeletedAtIsNullAndIdNot(normalizedNumber, id)) {
            throw new BusinessException(
                    HttpStatus.CONFLICT,
                    "VEHICLE_EXISTS",
                    "This vehicle already exists in your fleet registry",
                    List.of(
                            new FieldErrorItem(
                                    "vehicleNumber", "This vehicle already exists in your fleet registry")));
        }

        VehicleDto beforeDto = VehicleDto.from(vehicle);
        String vehicleType = request.vehicleType().trim();
        BigDecimal capacityTons =
                CapacityConverter.toTons(vehicleType, request.capacity(), request.capacityUnit());
        boolean isActive = request.isActive() == null ? vehicle.isActive() : request.isActive();

        vehicle.update(
                normalizedNumber,
                vehicleType,
                capacityTons,
                trimToNull(request.makeModel()),
                request.year(),
                isActive,
                clock.instant());

        Vehicle saved = vehicleRepository.save(vehicle);
        VehicleDto afterDto = VehicleDto.from(saved);
        auditService.record("UPDATE", "VEHICLE", saved.getId(), beforeDto, afterDto);
        return afterDto;
    }

    @Transactional
    public void softDelete(UUID id, Authentication authentication) {
        if (!permissionService.canManageRecords(authentication)) {
            throw new AccessDeniedException("Permission denied");
        }
        Vehicle vehicle =
                vehicleRepository
                        .findByIdAndDeletedAtIsNull(id)
                        .orElseThrow(
                                () ->
                                        new BusinessException(
                                                HttpStatus.NOT_FOUND, "VEHICLE_NOT_FOUND", "Vehicle not found"));

        VehicleDto beforeDto = VehicleDto.from(vehicle);
        vehicle.softDelete(clock.instant());
        Vehicle saved = vehicleRepository.save(vehicle);
        auditService.record("DELETE", "VEHICLE", saved.getId(), beforeDto, VehicleDto.from(saved));
    }

    @Transactional
    public VehicleDto restore(UUID id, Authentication authentication) {
        if (!permissionService.canRestoreRecords(authentication)) {
            throw new AccessDeniedException("Only admins can restore deleted vehicles");
        }
        Vehicle vehicle =
                vehicleRepository
                        .findById(id)
                        .orElseThrow(
                                () ->
                                        new BusinessException(
                                                HttpStatus.NOT_FOUND, "VEHICLE_NOT_FOUND", "Vehicle not found"));
        if (vehicle.getDeletedAt() == null) {
            return VehicleDto.from(vehicle);
        }
        if (vehicleRepository.existsByVehicleNumberAndDeletedAtIsNull(vehicle.getVehicleNumber())) {
            throw new BusinessException(
                    HttpStatus.CONFLICT,
                    "VEHICLE_EXISTS",
                    "An active vehicle with this number already exists",
                    List.of(
                            new FieldErrorItem(
                                    "vehicleNumber", "An active vehicle with this number already exists")));
        }

        VehicleDto beforeDto = VehicleDto.from(vehicle);
        vehicle.restore(clock.instant());
        Vehicle saved = vehicleRepository.save(vehicle);
        VehicleDto afterDto = VehicleDto.from(saved);
        auditService.record("RESTORE", "VEHICLE", saved.getId(), beforeDto, afterDto);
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
