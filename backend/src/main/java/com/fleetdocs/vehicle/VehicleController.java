package com.fleetdocs.vehicle;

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
@RequestMapping("/api/v1/vehicles")
public class VehicleController {

    private final VehicleService vehicleService;

    public VehicleController(VehicleService vehicleService) {
        this.vehicleService = vehicleService;
    }

    @GetMapping
    @PreAuthorize("@permissionService.canManageRecords(authentication)")
    public PageResponse<VehicleDto> list(
            @RequestParam(defaultValue = "") String search,
            @RequestParam(defaultValue = "ALL") String status,
            @RequestParam(defaultValue = "") String type,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "createdAt") String sortBy,
            @RequestParam(defaultValue = "desc") String sortDir,
            Authentication authentication) {
        return vehicleService.list(search, status, type, page, size, sortBy, sortDir, authentication);
    }

    @GetMapping("/{id}")
    @PreAuthorize("@permissionService.canManageRecords(authentication)")
    public VehicleDto get(@PathVariable UUID id, Authentication authentication) {
        return vehicleService.get(id, authentication);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("@permissionService.canManageRecords(authentication)")
    public VehicleDto create(
            @Valid @RequestBody VehicleRequest request, Authentication authentication) {
        return vehicleService.create(request, authentication);
    }

    @PutMapping("/{id}")
    @PreAuthorize("@permissionService.canManageRecords(authentication)")
    public VehicleDto update(
            @PathVariable UUID id,
            @Valid @RequestBody VehicleRequest request,
            Authentication authentication) {
        return vehicleService.update(id, request, authentication);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("@permissionService.canManageRecords(authentication)")
    public void delete(@PathVariable UUID id, Authentication authentication) {
        vehicleService.softDelete(id, authentication);
    }

    @PostMapping("/{id}/restore")
    @PreAuthorize("@permissionService.canRestoreRecords(authentication)")
    public VehicleDto restore(@PathVariable UUID id, Authentication authentication) {
        return vehicleService.restore(id, authentication);
    }
}
