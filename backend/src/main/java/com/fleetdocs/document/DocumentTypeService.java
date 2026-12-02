package com.fleetdocs.document;

import com.fleetdocs.auth.PermissionService;
import com.fleetdocs.common.api.BusinessException;
import java.util.List;
import java.util.Locale;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class DocumentTypeService {

    private final DocumentTypeRepository documentTypeRepository;
    private final PermissionService permissionService;

    public DocumentTypeService(
            DocumentTypeRepository documentTypeRepository, PermissionService permissionService) {
        this.documentTypeRepository = documentTypeRepository;
        this.permissionService = permissionService;
    }

    @Transactional(readOnly = true)
    public List<DocumentTypeDto> listActiveBySection(String section, Authentication authentication) {
        if (!permissionService.canManageRecords(authentication)) {
            throw new AccessDeniedException("Permission denied");
        }
        OwnerCategory category;
        try {
            category = OwnerCategory.valueOf(section.trim().toUpperCase(Locale.ROOT));
        } catch (Exception ex) {
            throw new BusinessException(
                    HttpStatus.BAD_REQUEST,
                    "VALIDATION_ERROR",
                    "section must be VEHICLE, DRIVER, or COMPANY");
        }
        return documentTypeRepository
                .findByOwnerCategoryAndIsActiveTrueOrderByIsSystemDescNameAsc(category)
                .stream()
                .map(DocumentTypeDto::from)
                .toList();
    }
}
