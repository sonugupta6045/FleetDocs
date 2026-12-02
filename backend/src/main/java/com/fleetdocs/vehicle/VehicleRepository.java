package com.fleetdocs.vehicle;

import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface VehicleRepository extends JpaRepository<Vehicle, UUID> {

    boolean existsByVehicleNumberAndDeletedAtIsNull(String vehicleNumber);

    boolean existsByVehicleNumberAndDeletedAtIsNullAndIdNot(String vehicleNumber, UUID id);

    Optional<Vehicle> findByIdAndDeletedAtIsNull(UUID id);

    @Query(
            """
            SELECT v FROM Vehicle v
            WHERE (:status = 'DELETED' AND v.deletedAt IS NOT NULL
                   OR :status <> 'DELETED' AND v.deletedAt IS NULL)
              AND (:status = 'ALL' OR :status = 'DELETED'
                   OR (:status = 'ACTIVE' AND v.isActive = TRUE)
                   OR (:status = 'INACTIVE' AND v.isActive = FALSE))
              AND (:vehicleType = '' OR LOWER(v.vehicleType) = LOWER(:vehicleType))
              AND (:search = '' OR LOWER(v.vehicleNumber) LIKE LOWER(CONCAT('%', :search, '%'))
                   OR LOWER(COALESCE(v.makeModel, '')) LIKE LOWER(CONCAT('%', :search, '%')))
            """)
    Page<Vehicle> search(
            @Param("search") String search,
            @Param("status") String status,
            @Param("vehicleType") String vehicleType,
            Pageable pageable);
}
