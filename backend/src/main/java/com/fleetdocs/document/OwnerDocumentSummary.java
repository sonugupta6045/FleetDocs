package com.fleetdocs.document;

public record OwnerDocumentSummary(
        int uploadedMandatoryCount,
        int totalMandatoryCount,
        int uploadedTotalCount,
        int totalActiveTypesCount,
        int expiredCount,
        int expiringCount,
        int missingMandatoryCount,
        DocumentStatus overallStatus) {

    public static OwnerDocumentSummary empty() {
        return new OwnerDocumentSummary(0, 0, 0, 0, 0, 0, 0, DocumentStatus.MISSING);
    }
}
