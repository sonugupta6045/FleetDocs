package com.fleetdocs.alert;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "alert")
public class Alert {

    @Id
    private UUID id;

    @Column(name = "document_version_id", nullable = false)
    private UUID documentVersionId;

    @Column(name = "trigger_type", nullable = false, length = 32)
    private String triggerType;

    @Column(nullable = false, length = 32)
    private String channel;

    @Column(name = "recipient_user_id")
    private UUID recipientUserId;

    @Column(nullable = false, length = 32)
    private String status;

    @Column(name = "retry_count", nullable = false)
    private int retryCount;

    @Column(name = "scheduled_for", nullable = false)
    private Instant scheduledFor;

    @Column(name = "sent_at")
    private Instant sentAt;

    @Column(name = "error_message", columnDefinition = "TEXT")
    private String errorMessage;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "next_retry_at")
    private Instant nextRetryAt;

    protected Alert() {}

    public Alert(
            UUID id,
            UUID documentVersionId,
            String triggerType,
            String channel,
            UUID recipientUserId,
            String status,
            Instant scheduledFor,
            Instant createdAt) {
        this.id = id;
        this.documentVersionId = documentVersionId;
        this.triggerType = triggerType;
        this.channel = channel;
        this.recipientUserId = recipientUserId;
        this.status = status;
        this.scheduledFor = scheduledFor;
        this.createdAt = createdAt;
    }

    public UUID getId() {
        return id;
    }

    public UUID getDocumentVersionId() {
        return documentVersionId;
    }

    public String getTriggerType() {
        return triggerType;
    }

    public String getChannel() {
        return channel;
    }

    public String getStatus() {
        return status;
    }

    public UUID getRecipientUserId() {
        return recipientUserId;
    }

    public int getRetryCount() {
        return retryCount;
    }

    public Instant getScheduledFor() {
        return scheduledFor;
    }

    public Instant getSentAt() {
        return sentAt;
    }

    public String getErrorMessage() {
        return errorMessage;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getNextRetryAt() {
        return nextRetryAt;
    }

    public void reschedule(Instant nextWindow) {
        this.scheduledFor = nextWindow;
    }

    public void markSent(Instant sentAt) {
        this.status = "SENT";
        this.sentAt = sentAt;
        this.errorMessage = null;
        this.nextRetryAt = null;
    }

    public void recordRetryOrFail(String errorMessage, Instant now, Instant nextRetryAt) {
        this.retryCount += 1;
        this.errorMessage = errorMessage;
        if (this.retryCount >= 3) {
            this.status = "FAILED";
            this.nextRetryAt = null;
        } else {
            this.nextRetryAt = nextRetryAt;
        }
    }
}
