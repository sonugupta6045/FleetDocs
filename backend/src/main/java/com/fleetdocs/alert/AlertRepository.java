package com.fleetdocs.alert;

import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface AlertRepository extends JpaRepository<Alert, UUID> {

    List<Alert> findByDocumentVersionId(UUID documentVersionId);

    @Query(
            """
            SELECT a FROM Alert a
            WHERE a.status = 'PENDING'
              AND a.channel = :channel
              AND (a.nextRetryAt IS NULL OR a.nextRetryAt <= :now)
            ORDER BY a.createdAt ASC
            """)
    List<Alert> findReadyPendingByChannel(@Param("channel") String channel, @Param("now") Instant now);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("UPDATE Alert a SET a.status = 'CANCELLED' WHERE a.documentVersionId = :versionId AND a.status = 'PENDING'")
    int cancelPendingByDocumentVersionId(@Param("versionId") UUID versionId);

    @Modifying
    @Query(
            value =
                    """
                    INSERT INTO alert (id, document_version_id, trigger_type, channel, recipient_user_id, status, retry_count, scheduled_for, created_at)
                    VALUES (:id, :versionId, :triggerType, :channel, :recipientUserId, 'PENDING', 0, :scheduledFor, :createdAt)
                    ON CONFLICT (document_version_id, trigger_type, channel, recipient_user_id) DO NOTHING
                    """,
            nativeQuery = true)
    int insertIfAbsent(
            @Param("id") UUID id,
            @Param("versionId") UUID versionId,
            @Param("triggerType") String triggerType,
            @Param("channel") String channel,
            @Param("recipientUserId") UUID recipientUserId,
            @Param("scheduledFor") Instant scheduledFor,
            @Param("createdAt") Instant createdAt);
}
