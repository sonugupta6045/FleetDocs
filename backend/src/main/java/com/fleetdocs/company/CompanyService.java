package com.fleetdocs.company;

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
public class CompanyService {

    private static final Set<String> ALLOWED_SORT_FIELDS =
            Set.of("name", "gstNumber", "createdAt", "updatedAt");

    private final CompanyRepository companyRepository;
    private final AuditService auditService;
    private final PermissionService permissionService;
    private final OwnerDocumentSummaryService documentSummaryService;
    private final Clock clock;

    public CompanyService(
            CompanyRepository companyRepository,
            AuditService auditService,
            PermissionService permissionService,
            OwnerDocumentSummaryService documentSummaryService,
            Clock clock) {
        this.companyRepository = companyRepository;
        this.auditService = auditService;
        this.permissionService = permissionService;
        this.documentSummaryService = documentSummaryService;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public PageResponse<CompanyDto> list(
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
            throw new AccessDeniedException("Only admins can view deleted companies");
        }

        String safeSearch = search == null ? "" : search.trim();
        String sortField = ALLOWED_SORT_FIELDS.contains(sortBy) ? sortBy : "createdAt";
        Sort.Direction direction =
                "asc".equalsIgnoreCase(sortDir) ? Sort.Direction.ASC : Sort.Direction.DESC;
        Pageable pageable =
                PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100), Sort.by(direction, sortField));

        Page<Company> entityPage = companyRepository.search(safeSearch, normalizedStatus, pageable);
        List<UUID> ids = entityPage.getContent().stream().map(Company::getId).toList();
        Map<UUID, OwnerDocumentSummary> summaries =
                documentSummaryService.summarizeForOwners(OwnerCategory.COMPANY, ids);
        Page<CompanyDto> result = entityPage.map(c -> CompanyDto.from(c, summaries.get(c.getId())));
        return PageResponse.from(result);
    }

    @Transactional(readOnly = true)
    public CompanyDto get(UUID id, Authentication authentication) {
        if (!permissionService.canManageRecords(authentication)) {
            throw new AccessDeniedException("Permission denied");
        }
        Company company =
                companyRepository
                        .findByIdAndDeletedAtIsNull(id)
                        .orElseThrow(
                                () ->
                                        new BusinessException(
                                                HttpStatus.NOT_FOUND, "COMPANY_NOT_FOUND", "Company not found"));
        OwnerDocumentSummary summary =
                documentSummaryService.summarizeForOwner(OwnerCategory.COMPANY, company.getId());
        return CompanyDto.from(company, summary);
    }

    @Transactional
    public CompanyDto create(CompanyRequest request, Authentication authentication) {
        if (!permissionService.canManageRecords(authentication)) {
            throw new AccessDeniedException("Permission denied");
        }
        String normalizedGst = IndianContactValidator.normalizeAndValidateGst(request.gstNumber());
        String normalizedPhone = IndianContactValidator.normalizeOptionalPhone(request.phone());
        boolean isActive = request.isActive() == null || request.isActive();

        Company company =
                new Company(
                        UUID.randomUUID(),
                        request.name().trim(),
                        normalizedGst,
                        trimToNull(request.contactName()),
                        normalizedPhone,
                        trimToNull(request.email()),
                        trimToNull(request.address()),
                        isActive,
                        clock.instant());

        Company saved = companyRepository.save(company);
        CompanyDto afterDto = CompanyDto.from(saved);
        auditService.record("CREATE", "COMPANY", saved.getId(), null, afterDto);
        return afterDto;
    }

    @Transactional
    public CompanyDto update(UUID id, CompanyRequest request, Authentication authentication) {
        if (!permissionService.canManageRecords(authentication)) {
            throw new AccessDeniedException("Permission denied");
        }
        Company company =
                companyRepository
                        .findByIdAndDeletedAtIsNull(id)
                        .orElseThrow(
                                () ->
                                        new BusinessException(
                                                HttpStatus.NOT_FOUND, "COMPANY_NOT_FOUND", "Company not found"));

        CompanyDto beforeDto = CompanyDto.from(company);
        String normalizedGst = IndianContactValidator.normalizeAndValidateGst(request.gstNumber());
        String normalizedPhone = IndianContactValidator.normalizeOptionalPhone(request.phone());
        boolean isActive = request.isActive() == null ? company.isActive() : request.isActive();

        company.update(
                request.name().trim(),
                normalizedGst,
                trimToNull(request.contactName()),
                normalizedPhone,
                trimToNull(request.email()),
                trimToNull(request.address()),
                isActive,
                clock.instant());

        Company saved = companyRepository.save(company);
        CompanyDto afterDto = CompanyDto.from(saved);
        auditService.record("UPDATE", "COMPANY", saved.getId(), beforeDto, afterDto);
        return afterDto;
    }

    @Transactional
    public void softDelete(UUID id, Authentication authentication) {
        if (!permissionService.canManageRecords(authentication)) {
            throw new AccessDeniedException("Permission denied");
        }
        Company company =
                companyRepository
                        .findByIdAndDeletedAtIsNull(id)
                        .orElseThrow(
                                () ->
                                        new BusinessException(
                                                HttpStatus.NOT_FOUND, "COMPANY_NOT_FOUND", "Company not found"));

        CompanyDto beforeDto = CompanyDto.from(company);
        company.softDelete(clock.instant());
        Company saved = companyRepository.save(company);
        auditService.record("DELETE", "COMPANY", saved.getId(), beforeDto, CompanyDto.from(saved));
    }

    @Transactional
    public CompanyDto restore(UUID id, Authentication authentication) {
        if (!permissionService.canRestoreRecords(authentication)) {
            throw new AccessDeniedException("Only admins can restore deleted companies");
        }
        Company company =
                companyRepository
                        .findById(id)
                        .orElseThrow(
                                () ->
                                        new BusinessException(
                                                HttpStatus.NOT_FOUND, "COMPANY_NOT_FOUND", "Company not found"));
        if (company.getDeletedAt() == null) {
            return CompanyDto.from(company);
        }

        CompanyDto beforeDto = CompanyDto.from(company);
        company.restore(clock.instant());
        Company saved = companyRepository.save(company);
        CompanyDto afterDto = CompanyDto.from(saved);
        auditService.record("RESTORE", "COMPANY", saved.getId(), beforeDto, afterDto);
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
