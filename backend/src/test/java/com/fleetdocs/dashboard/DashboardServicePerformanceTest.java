package com.fleetdocs.dashboard;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.fleetdocs.audit.AuditLogRepository;
import com.fleetdocs.auth.PermissionService;
import com.fleetdocs.company.CompanyRepository;
import com.fleetdocs.document.Document;
import com.fleetdocs.document.DocumentRepository;
import com.fleetdocs.document.DocumentType;
import com.fleetdocs.document.DocumentTypeRepository;
import com.fleetdocs.document.DocumentVersion;
import com.fleetdocs.document.DocumentVersionRepository;
import com.fleetdocs.document.OwnerCategory;
import com.fleetdocs.driver.DriverRepository;
import com.fleetdocs.user.AppUser;
import com.fleetdocs.user.AppUserRepository;
import com.fleetdocs.user.Role;
import com.fleetdocs.vehicle.Vehicle;
import com.fleetdocs.vehicle.VehicleRepository;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;

class DashboardServicePerformanceTest {

    @Test
    void computesDashboardWithFiftyThousandDocumentsUnder300Ms() {
        Clock clock = Clock.fixed(Instant.parse("2026-12-01T08:00:00Z"), ZoneId.of("Asia/Kolkata"));
        Instant now = clock.instant();

        VehicleRepository vehicleRepo = mock(VehicleRepository.class);
        DriverRepository driverRepo = mock(DriverRepository.class);
        CompanyRepository companyRepo = mock(CompanyRepository.class);
        DocumentTypeRepository docTypeRepo = mock(DocumentTypeRepository.class);
        DocumentRepository docRepo = mock(DocumentRepository.class);
        DocumentVersionRepository verRepo = mock(DocumentVersionRepository.class);
        AuditLogRepository auditRepo = mock(AuditLogRepository.class);
        AppUserRepository userRepo = mock(AppUserRepository.class);

        DocumentType dt = new DocumentType(
                UUID.randomUUID(),
                "Insurance",
                OwnerCategory.VEHICLE,
                false,
                true,
                new Integer[] {30, 15, 7, 1},
                true,
                now);

        when(docTypeRepo.findByOwnerCategoryAndIsActiveTrueOrderByIsSystemDescNameAsc(OwnerCategory.VEHICLE))
                .thenReturn(List.of(dt));
        when(docTypeRepo.findByOwnerCategoryAndIsActiveTrueOrderByIsSystemDescNameAsc(OwnerCategory.DRIVER))
                .thenReturn(List.of());
        when(docTypeRepo.findByOwnerCategoryAndIsActiveTrueOrderByIsSystemDescNameAsc(OwnerCategory.COMPANY))
                .thenReturn(List.of());

        List<Vehicle> vehicles = new ArrayList<>(50_000);
        List<Document> docs = new ArrayList<>(50_000);
        List<DocumentVersion> versions = new ArrayList<>(50_000);

        for (int i = 0; i < 50_000; i++) {
            UUID vid = UUID.randomUUID();
            vehicles.add(new Vehicle(vid, "MH12AB" + String.format("%04d", i % 10000), "Truck", new BigDecimal("9.5"), null, 2022, true, now));
            UUID did = UUID.randomUUID();
            docs.add(new Document(did, dt, vid, null, null, null, false, now));
            LocalDate expiry = (i % 10 == 0) ? LocalDate.of(2026, 12, 10) : LocalDate.of(2027, 6, 1);
            versions.add(new DocumentVersion(UUID.randomUUID(), did, 1, "DOC-" + i, LocalDate.of(2026, 1, 1), expiry, null, null, null, null, null, true, null, null, now));
        }

        when(vehicleRepo.findAll()).thenReturn(vehicles);
        when(driverRepo.findAll()).thenReturn(List.of());
        when(companyRepo.findAll()).thenReturn(List.of());
        when(docRepo.findAllActiveWithType()).thenReturn(docs);
        when(verRepo.findByIsCurrentTrue()).thenReturn(versions);

        DashboardService service = new DashboardService(
                vehicleRepo, driverRepo, companyRepo, docTypeRepo, docRepo, verRepo, auditRepo, userRepo, new PermissionService(), clock);

        AppUser user = new AppUser(UUID.randomUUID(), "user@fleetdocs.in", "hash", "Owner", Role.USER, true, now);
        Authentication auth = new UsernamePasswordAuthenticationToken(user, null, List.of());

        // Warmup JIT
        for (int w = 0; w < 3; w++) {
            service.getDashboard("ALL", auth);
        }

        long startNs = System.nanoTime();
        DashboardDto dto = service.getDashboard("ALL", auth);
        long elapsedMs = (System.nanoTime() - startNs) / 1_000_000;

        System.out.println("Dashboard 50,000 documents elapsedMs=" + elapsedMs);
        assertThat(dto.totalCount()).isEqualTo(50_000L);
        assertThat(elapsedMs).isLessThan(300L);
    }
}
