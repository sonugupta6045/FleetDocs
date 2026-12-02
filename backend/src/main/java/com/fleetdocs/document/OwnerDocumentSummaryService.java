package com.fleetdocs.document;

import java.time.Clock;
import java.time.Instant;
import java.util.Collection;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class OwnerDocumentSummaryService {

    private final DocumentTypeRepository documentTypeRepository;
    private final DocumentRepository documentRepository;
    private final DocumentVersionRepository versionRepository;
    private final Clock clock;

    public OwnerDocumentSummaryService(
            DocumentTypeRepository documentTypeRepository,
            DocumentRepository documentRepository,
            DocumentVersionRepository versionRepository,
            Clock clock) {
        this.documentTypeRepository = documentTypeRepository;
        this.documentRepository = documentRepository;
        this.versionRepository = versionRepository;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public OwnerDocumentSummary summarizeForOwner(OwnerCategory category, UUID ownerId) {
        if (ownerId == null) {
            return OwnerDocumentSummary.empty();
        }
        return summarizeForOwners(category, List.of(ownerId))
                .getOrDefault(ownerId, OwnerDocumentSummary.empty());
    }

    @Transactional(readOnly = true)
    public Map<UUID, OwnerDocumentSummary> summarizeForOwners(
            OwnerCategory category, Collection<UUID> ownerIds) {
        if (ownerIds == null || ownerIds.isEmpty()) {
            return Map.of();
        }

        List<DocumentType> activeTypes =
                documentTypeRepository.findByOwnerCategoryAndIsActiveTrueOrderByIsSystemDescNameAsc(category);
        List<Document> docs = documentRepository.findByOwners(category.name(), ownerIds);

        List<UUID> docIds = docs.stream().map(Document::getId).toList();
        Map<UUID, DocumentVersion> currentVersionsByDocId =
                docIds.isEmpty()
                        ? Map.of()
                        : versionRepository.findByDocumentIdInAndIsCurrentTrue(docIds).stream()
                                .collect(Collectors.toMap(DocumentVersion::getDocumentId, v -> v, (a, b) -> a));

        Map<UUID, Map<UUID, Document>> docsByOwnerAndType = new HashMap<>();
        for (Document doc : docs) {
            UUID ownerId = doc.getOwnerId();
            if (ownerId == null) {
                continue;
            }
            docsByOwnerAndType
                    .computeIfAbsent(ownerId, k -> new HashMap<>())
                    .putIfAbsent(doc.getDocumentType().getId(), doc);
        }

        Instant now = clock.instant();
        Map<UUID, OwnerDocumentSummary> result = new HashMap<>(ownerIds.size());
        for (UUID ownerId : ownerIds) {
            Map<UUID, Document> ownerDocs = docsByOwnerAndType.getOrDefault(ownerId, Map.of());
            result.put(ownerId, computeSummary(activeTypes, ownerDocs, currentVersionsByDocId, now));
        }
        return result;
    }

    private static OwnerDocumentSummary computeSummary(
            List<DocumentType> activeTypes,
            Map<UUID, Document> ownerDocs,
            Map<UUID, DocumentVersion> currentVersionsByDocId,
            Instant now) {
        int uploadedMandatoryCount = 0;
        int totalMandatoryCount = 0;
        int uploadedTotalCount = 0;
        int totalActiveTypesCount = activeTypes.size();
        int expiredCount = 0;
        int expiringCount = 0;
        int missingMandatoryCount = 0;
        boolean hasMissingDate = false;

        for (DocumentType dt : activeTypes) {
            if (dt.isMandatory()) {
                totalMandatoryCount++;
            }
            Document doc = ownerDocs.get(dt.getId());
            DocumentVersion current = doc == null ? null : currentVersionsByDocId.get(doc.getId());
            boolean hasDocument = doc != null && current != null;
            if (hasDocument) {
                uploadedTotalCount++;
                if (dt.isMandatory()) {
                    uploadedMandatoryCount++;
                }
                boolean effectiveNoExpiry = dt.isNoExpiry() || doc.isNoExpiry();
                DocumentStatus status =
                        StatusCalculator.calculate(
                                        current.getExpiryDate(),
                                        effectiveNoExpiry,
                                        true,
                                        now,
                                        StatusCalculator.IST)
                                .status();
                if (status == DocumentStatus.EXPIRED) {
                    expiredCount++;
                } else if (status == DocumentStatus.EXPIRING) {
                    expiringCount++;
                } else if (status == DocumentStatus.MISSING_DATE) {
                    hasMissingDate = true;
                }
            } else if (dt.isMandatory()) {
                missingMandatoryCount++;
            }
        }

        DocumentStatus overallStatus;
        if (expiredCount > 0) {
            overallStatus = DocumentStatus.EXPIRED;
        } else if (expiringCount > 0) {
            overallStatus = DocumentStatus.EXPIRING;
        } else if (missingMandatoryCount > 0) {
            overallStatus = DocumentStatus.MISSING;
        } else if (hasMissingDate) {
            overallStatus = DocumentStatus.MISSING_DATE;
        } else if (uploadedTotalCount == 0 && totalActiveTypesCount > 0) {
            overallStatus = DocumentStatus.MISSING;
        } else {
            overallStatus = DocumentStatus.VALID;
        }

        return new OwnerDocumentSummary(
                uploadedMandatoryCount,
                totalMandatoryCount,
                uploadedTotalCount,
                totalActiveTypesCount,
                expiredCount,
                expiringCount,
                missingMandatoryCount,
                overallStatus);
    }
}
