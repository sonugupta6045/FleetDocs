package com.fleetdocs.document;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "document")
public class Document {

    @Id
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "document_type_id", nullable = false)
    private DocumentType documentType;

    @Column(name = "vehicle_id")
    private UUID vehicleId;

    @Column(name = "driver_id")
    private UUID driverId;

    @Column(name = "company_id")
    private UUID companyId;

    private String label;

    @Column(name = "no_expiry", nullable = false)
    private boolean noExpiry;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @Column(name = "deleted_at")
    private Instant deletedAt;

    protected Document() {}

    public Document(
            UUID id,
            DocumentType documentType,
            UUID vehicleId,
            UUID driverId,
            UUID companyId,
            String label,
            boolean noExpiry,
            Instant now) {
        this.id = id;
        this.documentType = documentType;
        this.vehicleId = vehicleId;
        this.driverId = driverId;
        this.companyId = companyId;
        this.label = label;
        this.noExpiry = noExpiry;
        this.createdAt = now;
        this.updatedAt = now;
    }

    public UUID getId() {
        return id;
    }

    public DocumentType getDocumentType() {
        return documentType;
    }

    public UUID getVehicleId() {
        return vehicleId;
    }

    public UUID getDriverId() {
        return driverId;
    }

    public UUID getCompanyId() {
        return companyId;
    }

    public String getLabel() {
        return label;
    }

    public boolean isNoExpiry() {
        return noExpiry;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }

    public Instant getDeletedAt() {
        return deletedAt;
    }

    public OwnerCategory getOwnerCategory() {
        if (vehicleId != null) return OwnerCategory.VEHICLE;
        if (driverId != null) return OwnerCategory.DRIVER;
        return OwnerCategory.COMPANY;
    }

    public UUID getOwnerId() {
        if (vehicleId != null) return vehicleId;
        if (driverId != null) return driverId;
        return companyId;
    }

    public void touch(Instant now) {
        this.updatedAt = now;
    }

    public void updateNoExpiry(boolean noExpiry, Instant now) {
        this.noExpiry = noExpiry;
        this.updatedAt = now;
    }
}
