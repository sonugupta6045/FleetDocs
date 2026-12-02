package com.fleetdocs.document;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "document_type")
public class DocumentType {

    @Id
    private UUID id;

    @Column(nullable = false, length = 128)
    private String name;

    @Enumerated(EnumType.STRING)
    @Column(name = "owner_category", nullable = false, length = 32)
    private OwnerCategory ownerCategory;

    @Column(name = "no_expiry", nullable = false)
    private boolean noExpiry;

    @Column(name = "is_mandatory", nullable = false)
    private boolean isMandatory;

    @Column(name = "reminder_days", nullable = false, columnDefinition = "integer[]")
    private Integer[] reminderDays;

    @Column(name = "is_active", nullable = false)
    private boolean isActive = true;

    @Column(name = "is_system", nullable = false)
    private boolean isSystem = false;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected DocumentType() {}

    public DocumentType(
            UUID id,
            String name,
            OwnerCategory ownerCategory,
            boolean noExpiry,
            boolean isMandatory,
            Integer[] reminderDays,
            boolean isActive,
            Instant now) {
        this.id = id;
        this.name = name;
        this.ownerCategory = ownerCategory;
        this.noExpiry = noExpiry;
        this.isMandatory = isMandatory;
        this.reminderDays = reminderDays;
        this.isActive = isActive;
        this.isSystem = false;
        this.createdAt = now;
        this.updatedAt = now;
    }

    public UUID getId() {
        return id;
    }

    public String getName() {
        return name;
    }

    public OwnerCategory getOwnerCategory() {
        return ownerCategory;
    }

    public boolean isNoExpiry() {
        return noExpiry;
    }

    public boolean isMandatory() {
        return isMandatory;
    }

    public void update(
            String name,
            boolean noExpiry,
            boolean isMandatory,
            Integer[] reminderDays,
            boolean isActive,
            Instant now) {
        this.name = name;
        this.noExpiry = noExpiry;
        this.isMandatory = isMandatory;
        this.reminderDays = reminderDays;
        this.isActive = isActive;
        this.updatedAt = now;
    }

    public Integer[] getReminderDays() {
        return reminderDays;
    }

    public boolean isActive() {
        return isActive;
    }

    public boolean isSystem() {
        return isSystem;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }
}
