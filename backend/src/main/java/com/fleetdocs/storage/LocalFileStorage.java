package com.fleetdocs.storage;

import com.fleetdocs.common.api.BusinessException;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Optional;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

@Service
@ConditionalOnProperty(name = "app.storage.driver", havingValue = "local", matchIfMissing = true)
public class LocalFileStorage implements StorageService {

    private final Path rootDir;

    public LocalFileStorage(@Value("${app.storage.local-path:./storage}") String localPath) {
        this.rootDir = Path.of(localPath).toAbsolutePath().normalize();
    }

    @Override
    public String store(UUID documentId, UUID versionId, byte[] bytes, String contentType) {
        String key = documentId + "/" + versionId + "/file";
        Path target = resolveSafe(key);
        try {
            Files.createDirectories(target.getParent());
            Files.write(target, bytes);
            return key;
        } catch (IOException ex) {
            throw new IllegalStateException("Failed to store file locally", ex);
        }
    }

    @Override
    public byte[] load(String fileKey) {
        Path target = resolveSafe(fileKey);
        if (!Files.exists(target)) {
            throw new BusinessException(HttpStatus.NOT_FOUND, "FILE_NOT_FOUND", "Document file not found");
        }
        try {
            return Files.readAllBytes(target);
        } catch (IOException ex) {
            throw new IllegalStateException("Failed to read stored file", ex);
        }
    }

    @Override
    public Optional<String> getSignedUrl(String fileKey, String fileName, String contentType) {
        return Optional.empty();
    }

    @Override
    public void delete(String fileKey) {
        if (fileKey == null || fileKey.isBlank()) {
            return;
        }
        try {
            Files.deleteIfExists(resolveSafe(fileKey));
        } catch (IOException ex) {
            throw new IllegalStateException("Failed to delete stored file", ex);
        }
    }

    private Path resolveSafe(String fileKey) {
        Path resolved = rootDir.resolve(fileKey).normalize();
        if (!resolved.startsWith(rootDir)) {
            throw new IllegalArgumentException("Invalid storage key");
        }
        return resolved;
    }
}
