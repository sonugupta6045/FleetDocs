package com.fleetdocs.company;

import com.fleetdocs.common.api.PageResponse;
import jakarta.validation.Valid;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/companies")
public class CompanyController {

    private final CompanyService companyService;

    public CompanyController(CompanyService companyService) {
        this.companyService = companyService;
    }

    @GetMapping
    @PreAuthorize("@permissionService.canManageRecords(authentication)")
    public PageResponse<CompanyDto> list(
            @RequestParam(defaultValue = "") String search,
            @RequestParam(defaultValue = "ALL") String status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "createdAt") String sortBy,
            @RequestParam(defaultValue = "desc") String sortDir,
            Authentication authentication) {
        return companyService.list(search, status, page, size, sortBy, sortDir, authentication);
    }

    @GetMapping("/{id}")
    @PreAuthorize("@permissionService.canManageRecords(authentication)")
    public CompanyDto get(@PathVariable UUID id, Authentication authentication) {
        return companyService.get(id, authentication);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("@permissionService.canManageRecords(authentication)")
    public CompanyDto create(
            @Valid @RequestBody CompanyRequest request, Authentication authentication) {
        return companyService.create(request, authentication);
    }

    @PutMapping("/{id}")
    @PreAuthorize("@permissionService.canManageRecords(authentication)")
    public CompanyDto update(
            @PathVariable UUID id,
            @Valid @RequestBody CompanyRequest request,
            Authentication authentication) {
        return companyService.update(id, request, authentication);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("@permissionService.canManageRecords(authentication)")
    public void delete(@PathVariable UUID id, Authentication authentication) {
        companyService.softDelete(id, authentication);
    }

    @PostMapping("/{id}/restore")
    @PreAuthorize("@permissionService.canRestoreRecords(authentication)")
    public CompanyDto restore(@PathVariable UUID id, Authentication authentication) {
        return companyService.restore(id, authentication);
    }
}
