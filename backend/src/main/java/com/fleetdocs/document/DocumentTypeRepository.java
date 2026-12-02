package com.fleetdocs.document;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface DocumentTypeRepository extends JpaRepository<DocumentType, UUID> {

    List<DocumentType> findByOwnerCategoryAndIsActiveTrueOrderByIsSystemDescNameAsc(
            OwnerCategory ownerCategory);

    Optional<DocumentType> findByIdAndIsActiveTrue(UUID id);
}
