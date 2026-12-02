package com.fleetdocs.vehicle;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "vehicle")
public class Vehicle {

    @Id
    private UUID id;

    @Column(name = "vehicle_number", nullable = false)
    private String vehicleNumber;

    @Column(name = "vehicle_type", nullable = false)
    private String vehicleType;

    @Column(name = "capacity_tons", precision = 5, scale = 1)
    private BigDecimal capacityTons;

    @Column(name = "make_model")
    private String makeModel;

    private Integer year;

    @Column(name = "is_active", nullable = false)
    private boolean isActive = true;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @Column(name = "deleted_at")
    private Instant deletedAt;

    protected Vehicle() {}

    public Vehicle(
            UUID id,
            String vehicleNumber,
            String vehicleType,
            BigDecimal capacityTons,
            String makeModel,
            Integer year,
            boolean isActive,
            Instant now) {
        this.id = id;
        this.vehicleNumber = vehicleNumber;
        this.vehicleType = vehicleType;
        this.capacityTons = capacityTons;
        this.makeModel = makeModel;
        this.year = year;
        this.isActive = isActive;
        this.createdAt = now;
        this.updatedAt = now;
    }

    public UUID getId() {
        return id;
    }

    public String getVehicleNumber() {
        return vehicleNumber;
    }

    public String getVehicleType() {
        return vehicleType;
    }

    public BigDecimal getCapacityTons() {
        return capacityTons;
    }

    public String getMakeModel() {
        return makeModel;
    }

    public Integer getYear() {
        return year;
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
            String vehicleNumber,
            String vehicleType,
            BigDecimal capacityTons,
            String makeModel,
            Integer year,
            boolean isActive,
            Instant now) {
        this.vehicleNumber = vehicleNumber;
        this.vehicleType = vehicleType;
        this.capacityTons = capacityTons;
        this.makeModel = makeModel;
        this.year = year;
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
