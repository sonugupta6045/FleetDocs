package com.fleetdocs.driver;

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
@RequestMapping("/api/v1/drivers")
public class DriverController {

    private final DriverService driverService;

    public DriverController(DriverService driverService) {
        this.driverService = driverService;
    }

    @GetMapping
    @PreAuthorize("@permissionService.canManageRecords(authentication)")
    public PageResponse<DriverDto> list(
            @RequestParam(defaultValue = "") String search,
            @RequestParam(defaultValue = "ALL") String status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "createdAt") String sortBy,
            @RequestParam(defaultValue = "desc") String sortDir,
            Authentication authentication) {
        return driverService.list(search, status, page, size, sortBy, sortDir, authentication);
    }

    @GetMapping("/{id}")
    @PreAuthorize("@permissionService.canManageRecords(authentication)")
    public DriverDto get(@PathVariable UUID id, Authentication authentication) {
        return driverService.get(id, authentication);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("@permissionService.canManageRecords(authentication)")
    public DriverDto create(
            @Valid @RequestBody DriverRequest request, Authentication authentication) {
        return driverService.create(request, authentication);
    }

    @PutMapping("/{id}")
    @PreAuthorize("@permissionService.canManageRecords(authentication)")
    public DriverDto update(
            @PathVariable UUID id,
            @Valid @RequestBody DriverRequest request,
            Authentication authentication) {
        return driverService.update(id, request, authentication);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("@permissionService.canManageRecords(authentication)")
    public void delete(@PathVariable UUID id, Authentication authentication) {
        driverService.softDelete(id, authentication);
    }

    @PostMapping("/{id}/restore")
    @PreAuthorize("@permissionService.canRestoreRecords(authentication)")
    public DriverDto restore(@PathVariable UUID id, Authentication authentication) {
        return driverService.restore(id, authentication);
    }
}
