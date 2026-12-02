package com.fleetdocs.document;

import jakarta.validation.Valid;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/v1/documents")
public class DocumentController {

    private final DocumentService documentService;

    public DocumentController(DocumentService documentService) {
        this.documentService = documentService;
    }

    @GetMapping
    @PreAuthorize("@permissionService.canManageRecords(authentication)")
    public List<DocumentDto> listByOwner(
            @RequestParam OwnerCategory section,
            @RequestParam UUID ownerId,
            Authentication authentication) {
        return documentService.listByOwner(section, ownerId, authentication);
    }

    @GetMapping("/{id}")
    @PreAuthorize("@permissionService.canManageRecords(authentication)")
    public DocumentDto get(@PathVariable UUID id, Authentication authentication) {
        return documentService.get(id, authentication);
    }

    @PostMapping(consumes = MediaType.APPLICATION_JSON_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("@permissionService.canManageRecords(authentication)")
    public DocumentDto createJson(
            @Valid @RequestBody DocumentCreateRequest request, Authentication authentication) {
        return documentService.create(request, null, authentication);
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("@permissionService.canManageRecords(authentication)")
    public DocumentDto createMultipart(
            @RequestParam OwnerCategory section,
            @RequestParam UUID ownerId,
            @RequestParam UUID documentTypeId,
            @RequestParam(required = false) String label,
            @RequestParam(required = false) String docNumber,
            @RequestParam(required = false) LocalDate issueDate,
            @RequestParam(required = false) LocalDate expiryDate,
            @RequestParam(required = false, defaultValue = "false") Boolean noExpiry,
            @RequestParam(required = false) String notes,
            @RequestParam(required = false, defaultValue = "false") Boolean allowDuplicate,
            @RequestPart(value = "file", required = false) MultipartFile file,
            Authentication authentication) {
        DocumentCreateRequest request =
                new DocumentCreateRequest(
                        section,
                        ownerId,
                        documentTypeId,
                        label,
                        docNumber,
                        issueDate,
                        expiryDate,
                        noExpiry,
                        notes,
                        allowDuplicate);
        return documentService.create(request, file, authentication);
    }

    @GetMapping("/{id}/versions")
    @PreAuthorize("@permissionService.canManageRecords(authentication)")
    public List<DocumentVersionDto> listVersions(
            @PathVariable UUID id, Authentication authentication) {
        return documentService.listVersions(id, authentication);
    }

    @PostMapping(value = "/{id}/renewals", consumes = MediaType.APPLICATION_JSON_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("@permissionService.canManageRecords(authentication)")
    public DocumentDto renewJson(
            @PathVariable UUID id,
            @RequestBody DocumentRenewalRequest request,
            Authentication authentication) {
        return documentService.renew(id, request, null, authentication);
    }

    @PostMapping(value = "/{id}/renewals", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("@permissionService.canManageRecords(authentication)")
    public DocumentDto renewMultipart(
            @PathVariable UUID id,
            @RequestParam(required = false) String docNumber,
            @RequestParam(required = false) LocalDate issueDate,
            @RequestParam(required = false) LocalDate expiryDate,
            @RequestParam(required = false) Boolean noExpiry,
            @RequestParam(required = false) String notes,
            @RequestParam(required = false, defaultValue = "false") Boolean allowDuplicate,
            @RequestPart(value = "file", required = false) MultipartFile file,
            Authentication authentication) {
        DocumentRenewalRequest request =
                new DocumentRenewalRequest(
                        docNumber, issueDate, expiryDate, noExpiry, notes, allowDuplicate);
        return documentService.renew(id, request, file, authentication);
    }

    @GetMapping("/{id}/versions/{versionId}/file")
    @PreAuthorize("@permissionService.canManageRecords(authentication)")
    public ResponseEntity<?> downloadFile(
            @PathVariable UUID id,
            @PathVariable UUID versionId,
            @RequestParam(defaultValue = "false") boolean download,
            Authentication authentication) {
        DocumentService.FileDownloadResult result =
                documentService.getVersionFile(id, versionId, authentication);

        if (result.signedUrl() != null) {
            return ResponseEntity.ok(Map.of("url", result.signedUrl()));
        }

        ContentDisposition disposition =
                (download ? ContentDisposition.attachment() : ContentDisposition.inline())
                        .filename(result.fileName())
                        .build();

        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(result.contentType()))
                .header(HttpHeaders.CONTENT_DISPOSITION, disposition.toString())
                .body(result.bytes());
    }
}
