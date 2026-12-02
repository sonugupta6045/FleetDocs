package com.fleetdocs.document;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface DocumentRepository extends JpaRepository<Document, UUID> {

    Optional<Document> findByIdAndDeletedAtIsNull(UUID id);

    @Query("SELECT d FROM Document d JOIN FETCH d.documentType WHERE d.deletedAt IS NULL")
    List<Document> findAllActiveWithType();

    long countByDocumentTypeIdAndDeletedAtIsNull(UUID documentTypeId);

    @Query(
            """
            SELECT d FROM Document d
            JOIN FETCH d.documentType
            WHERE d.deletedAt IS NULL
              AND ((:section = 'VEHICLE' AND d.vehicleId = :ownerId)
                OR (:section = 'DRIVER' AND d.driverId = :ownerId)
                OR (:section = 'COMPANY' AND d.companyId = :ownerId))
            ORDER BY d.createdAt DESC
            """)
    List<Document> findByOwner(@Param("section") String section, @Param("ownerId") UUID ownerId);

    @Query(
            """
            SELECT d FROM Document d
            JOIN FETCH d.documentType
            WHERE d.deletedAt IS NULL
              AND ((:section = 'VEHICLE' AND d.vehicleId IN :ownerIds)
                OR (:section = 'DRIVER' AND d.driverId IN :ownerIds)
                OR (:section = 'COMPANY' AND d.companyId IN :ownerIds))
            """)
    List<Document> findByOwners(@Param("section") String section, @Param("ownerIds") Collection<UUID> ownerIds);
}
