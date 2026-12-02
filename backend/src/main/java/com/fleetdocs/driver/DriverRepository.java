package com.fleetdocs.driver;

import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface DriverRepository extends JpaRepository<Driver, UUID> {

    Optional<Driver> findByIdAndDeletedAtIsNull(UUID id);

    @Query(
            """
            SELECT d FROM Driver d
            WHERE (:status = 'DELETED' AND d.deletedAt IS NOT NULL
                   OR :status <> 'DELETED' AND d.deletedAt IS NULL)
              AND (:status = 'ALL' OR :status = 'DELETED'
                   OR (:status = 'ACTIVE' AND d.isActive = TRUE)
                   OR (:status = 'INACTIVE' AND d.isActive = FALSE))
              AND (:search = '' OR LOWER(d.fullName) LIKE LOWER(CONCAT('%', :search, '%'))
                   OR LOWER(COALESCE(d.phone, '')) LIKE LOWER(CONCAT('%', :search, '%'))
                   OR LOWER(COALESCE(d.licenseNumber, '')) LIKE LOWER(CONCAT('%', :search, '%')))
            """)
    Page<Driver> search(
            @Param("search") String search,
            @Param("status") String status,
            Pageable pageable);
}
