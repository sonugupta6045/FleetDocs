package com.fleetdocs.storage;

import java.util.Optional;
import java.util.UUID;

public interface StorageService {

    String store(UUID documentId, UUID versionId, byte[] bytes, String contentType);

    byte[] load(String fileKey);

    Optional<String> getSignedUrl(String fileKey, String fileName, String contentType);

    void delete(String fileKey);
}
