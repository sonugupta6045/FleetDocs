package com.fleetdocs.document;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

class OwnerDocumentSummaryServiceTest {

    private static final Instant NOW = Instant.parse("2026-12-02T12:00:00Z");

    @Test
    void computesValidExpiringExpiredAndMissingAcrossMandatoryAndOptionalTypes() {
        DocumentTypeRepository typeRepo = mock(DocumentTypeRepository.class);
        DocumentRepository docRepo = mock(DocumentRepository.class);
        DocumentVersionRepository versionRepo = mock(DocumentVersionRepository.class);
        Clock clock = Clock.fixed(NOW, ZoneOffset.UTC);

        OwnerDocumentSummaryService service =
                new OwnerDocumentSummaryService(typeRepo, docRepo, versionRepo, clock);

        DocumentType dlType = createDocType("Driving Licence", OwnerCategory.DRIVER, false, true);
        DocumentType aadhaarType = createDocType("Aadhaar Card", OwnerCategory.DRIVER, true, false);

        when(typeRepo.findByOwnerCategoryAndIsActiveTrueOrderByIsSystemDescNameAsc(OwnerCategory.DRIVER))
                .thenReturn(List.of(dlType, aadhaarType));

        UUID validDriverId = UUID.randomUUID();
        UUID expiringDriverId = UUID.randomUUID();
        UUID expiredDriverId = UUID.randomUUID();
        UUID missingDriverId = UUID.randomUUID();

        Document validDl = createDoc(dlType, validDriverId);
        Document expiringDl = createDoc(dlType, expiringDriverId);
        Document expiredDl = createDoc(dlType, expiredDriverId);

        when(docRepo.findByOwners("DRIVER", List.of(validDriverId, expiringDriverId, expiredDriverId, missingDriverId)))
                .thenReturn(List.of(validDl, expiringDl, expiredDl));

        DocumentVersion vValid = createVersion(validDl.getId(), LocalDate.of(2027, 6, 1));
        DocumentVersion vExpiring = createVersion(expiringDl.getId(), LocalDate.of(2026, 12, 15));
        DocumentVersion vExpired = createVersion(expiredDl.getId(), LocalDate.of(2026, 11, 1));

        when(versionRepo.findByDocumentIdInAndIsCurrentTrue(List.of(validDl.getId(), expiringDl.getId(), expiredDl.getId())))
                .thenReturn(List.of(vValid, vExpiring, vExpired));

        Map<UUID, OwnerDocumentSummary> summaries =
                service.summarizeForOwners(
                        OwnerCategory.DRIVER,
                        List.of(validDriverId, expiringDriverId, expiredDriverId, missingDriverId));

        OwnerDocumentSummary validSummary = summaries.get(validDriverId);
        assertThat(validSummary.overallStatus()).isEqualTo(DocumentStatus.VALID);
        assertThat(validSummary.uploadedMandatoryCount()).isEqualTo(1);
        assertThat(validSummary.totalMandatoryCount()).isEqualTo(1);
        assertThat(validSummary.missingMandatoryCount()).isZero();

        OwnerDocumentSummary expiringSummary = summaries.get(expiringDriverId);
        assertThat(expiringSummary.overallStatus()).isEqualTo(DocumentStatus.EXPIRING);
        assertThat(expiringSummary.expiringCount()).isEqualTo(1);

        OwnerDocumentSummary expiredSummary = summaries.get(expiredDriverId);
        assertThat(expiredSummary.overallStatus()).isEqualTo(DocumentStatus.EXPIRED);
        assertThat(expiredSummary.expiredCount()).isEqualTo(1);

        OwnerDocumentSummary missingSummary = summaries.get(missingDriverId);
        assertThat(missingSummary.overallStatus()).isEqualTo(DocumentStatus.MISSING);
        assertThat(missingSummary.missingMandatoryCount()).isEqualTo(1);
    }

    private static DocumentType createDocType(
            String name, OwnerCategory category, boolean noExpiry, boolean mandatory) {
        DocumentType dt = new DocumentType();
        ReflectionTestUtils.setField(dt, "id", UUID.randomUUID());
        ReflectionTestUtils.setField(dt, "name", name);
        ReflectionTestUtils.setField(dt, "ownerCategory", category);
        ReflectionTestUtils.setField(dt, "noExpiry", noExpiry);
        ReflectionTestUtils.setField(dt, "isMandatory", mandatory);
        ReflectionTestUtils.setField(dt, "isActive", true);
        return dt;
    }

    private static Document createDoc(DocumentType type, UUID driverId) {
        Document doc = new Document();
        ReflectionTestUtils.setField(doc, "id", UUID.randomUUID());
        ReflectionTestUtils.setField(doc, "documentType", type);
        ReflectionTestUtils.setField(doc, "driverId", driverId);
        return doc;
    }

    private static DocumentVersion createVersion(UUID docId, LocalDate expiryDate) {
        DocumentVersion v = new DocumentVersion();
        ReflectionTestUtils.setField(v, "id", UUID.randomUUID());
        ReflectionTestUtils.setField(v, "documentId", docId);
        ReflectionTestUtils.setField(v, "expiryDate", expiryDate);
        ReflectionTestUtils.setField(v, "isCurrent", true);
        return v;
    }
}
