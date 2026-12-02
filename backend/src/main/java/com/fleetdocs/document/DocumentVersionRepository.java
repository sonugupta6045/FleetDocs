package com.fleetdocs.document;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface DocumentVersionRepository extends JpaRepository<DocumentVersion, UUID> {

    Optional<DocumentVersion> findByDocumentIdAndIsCurrentTrue(UUID documentId);

    List<DocumentVersion> findByDocumentIdInAndIsCurrentTrue(Collection<UUID> documentIds);

    List<DocumentVersion> findByIsCurrentTrue();

    Optional<DocumentVersion> findByIdAndDocumentId(UUID id, UUID documentId);

    List<DocumentVersion> findByDocumentIdOrderByVersionNumberDesc(UUID documentId);

    @Query(
            """
            SELECT dv FROM DocumentVersion dv
            JOIN Document d ON dv.documentId = d.id
            WHERE d.deletedAt IS NULL
              AND dv.sha256Hash = :hash
              AND ((:section = 'VEHICLE' AND d.vehicleId = :ownerId)
                OR (:section = 'DRIVER' AND d.driverId = :ownerId)
                OR (:section = 'COMPANY' AND d.companyId = :ownerId))
            ORDER BY dv.createdAt DESC
            """)
    List<DocumentVersion> findDuplicateOnOwner(
            @Param("section") String section,
            @Param("ownerId") UUID ownerId,
            @Param("hash") String hash);
}
