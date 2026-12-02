package com.fleetdocs.company;

import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface CompanyRepository extends JpaRepository<Company, UUID> {

    Optional<Company> findByIdAndDeletedAtIsNull(UUID id);

    @Query(
            """
            SELECT c FROM Company c
            WHERE (:status = 'DELETED' AND c.deletedAt IS NOT NULL
                   OR :status <> 'DELETED' AND c.deletedAt IS NULL)
              AND (:status = 'ALL' OR :status = 'DELETED'
                   OR (:status = 'ACTIVE' AND c.isActive = TRUE)
                   OR (:status = 'INACTIVE' AND c.isActive = FALSE))
              AND (:search = '' OR LOWER(c.name) LIKE LOWER(CONCAT('%', :search, '%'))
                   OR LOWER(COALESCE(c.gstNumber, '')) LIKE LOWER(CONCAT('%', :search, '%'))
                   OR LOWER(COALESCE(c.contactName, '')) LIKE LOWER(CONCAT('%', :search, '%')))
            """)
    Page<Company> search(
            @Param("search") String search,
            @Param("status") String status,
            Pageable pageable);
}
