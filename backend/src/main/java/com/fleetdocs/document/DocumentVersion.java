package com.fleetdocs.document;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

@Entity
@Table(name = "document_version")
public class DocumentVersion {

    @Id
    private UUID id;

    @Column(name = "document_id", nullable = false)
    private UUID documentId;

    @Column(name = "version_number", nullable = false)
    private int versionNumber;

    @Column(name = "doc_number", length = 128)
    private String docNumber;

    @Column(name = "issue_date")
    private LocalDate issueDate;

    @Column(name = "expiry_date")
    private LocalDate expiryDate;

    @Column(name = "file_key", length = 512)
    private String fileKey;

    @Column(name = "file_name")
    private String fileName;

    @Column(name = "content_type", length = 128)
    private String contentType;

    @Column(name = "file_size_bytes")
    private Long fileSizeBytes;

    @Column(name = "sha256_hash", length = 64)
    private String sha256Hash;

    @Column(name = "is_current", nullable = false)
    private boolean isCurrent = true;

    @Column(columnDefinition = "TEXT")
    private String notes;

    @Column(name = "created_by")
    private UUID createdBy;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "superseded_at")
    private Instant supersededAt;

    @Column(name = "renewal_gap_days")
    private Integer renewalGapDays;

    protected DocumentVersion() {}

    public DocumentVersion(
            UUID id,
            UUID documentId,
            int versionNumber,
            String docNumber,
            LocalDate issueDate,
            LocalDate expiryDate,
            String fileKey,
            String fileName,
            String contentType,
            Long fileSizeBytes,
            String sha256Hash,
            boolean isCurrent,
            String notes,
            UUID createdBy,
            Instant createdAt) {
        this.id = id;
        this.documentId = documentId;
        this.versionNumber = versionNumber;
        this.docNumber = docNumber;
        this.issueDate = issueDate;
        this.expiryDate = expiryDate;
        this.fileKey = fileKey;
        this.fileName = fileName;
        this.contentType = contentType;
        this.fileSizeBytes = fileSizeBytes;
        this.sha256Hash = sha256Hash;
        this.isCurrent = isCurrent;
        this.notes = notes;
        this.createdBy = createdBy;
        this.createdAt = createdAt;
    }

    public UUID getId() {
        return id;
    }

    public UUID getDocumentId() {
        return documentId;
    }

    public int getVersionNumber() {
        return versionNumber;
    }

    public String getDocNumber() {
        return docNumber;
    }

    public LocalDate getIssueDate() {
        return issueDate;
    }

    public LocalDate getExpiryDate() {
        return expiryDate;
    }

    public String getFileKey() {
        return fileKey;
    }

    public String getFileName() {
        return fileName;
    }

    public String getContentType() {
        return contentType;
    }

    public Long getFileSizeBytes() {
        return fileSizeBytes;
    }

    public String getSha256Hash() {
        return sha256Hash;
    }

    public boolean isCurrent() {
        return isCurrent;
    }

    public String getNotes() {
        return notes;
    }

    public UUID getCreatedBy() {
        return createdBy;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getSupersededAt() {
        return supersededAt;
    }

    public Integer getRenewalGapDays() {
        return renewalGapDays;
    }

    public void setRenewalGapDays(Integer renewalGapDays) {
        this.renewalGapDays = renewalGapDays;
    }

    public void markNotCurrent() {
        this.isCurrent = false;
    }

    public void markSuperseded(Instant supersededAt) {
        this.isCurrent = false;
        this.supersededAt = supersededAt;
    }
}
