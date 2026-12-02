package com.fleetdocs.company;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "company")
public class Company {

    @Id
    private UUID id;

    @Column(nullable = false)
    private String name;

    @Column(name = "gst_number", length = 15)
    private String gstNumber;

    @Column(name = "contact_name")
    private String contactName;

    @Column(length = 16)
    private String phone;

    private String email;

    @Column(columnDefinition = "TEXT")
    private String address;

    @Column(name = "is_active", nullable = false)
    private boolean isActive = true;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @Column(name = "deleted_at")
    private Instant deletedAt;

    protected Company() {}

    public Company(
            UUID id,
            String name,
            String gstNumber,
            String contactName,
            String phone,
            String email,
            String address,
            boolean isActive,
            Instant now) {
        this.id = id;
        this.name = name;
        this.gstNumber = gstNumber;
        this.contactName = contactName;
        this.phone = phone;
        this.email = email;
        this.address = address;
        this.isActive = isActive;
        this.createdAt = now;
        this.updatedAt = now;
    }

    public UUID getId() {
        return id;
    }

    public String getName() {
        return name;
    }

    public String getGstNumber() {
        return gstNumber;
    }

    public String getContactName() {
        return contactName;
    }

    public String getPhone() {
        return phone;
    }

    public String getEmail() {
        return email;
    }

    public String getAddress() {
        return address;
    }

    public boolean isActive() {
        return isActive;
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

    public void update(
            String name,
            String gstNumber,
            String contactName,
            String phone,
            String email,
            String address,
            boolean isActive,
            Instant now) {
        this.name = name;
        this.gstNumber = gstNumber;
        this.contactName = contactName;
        this.phone = phone;
        this.email = email;
        this.address = address;
        this.isActive = isActive;
        this.updatedAt = now;
    }

    public void softDelete(Instant now) {
        this.deletedAt = now;
        this.updatedAt = now;
    }

    public void restore(Instant now) {
        this.deletedAt = null;
        this.updatedAt = now;
    }
}
