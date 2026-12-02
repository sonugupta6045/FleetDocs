ALTER TABLE alert
    DROP CONSTRAINT IF EXISTS uq_alert_version_trigger_channel,
    ADD COLUMN next_retry_at TIMESTAMPTZ,
    ADD CONSTRAINT uq_alert_version_trigger_channel_recipient
        UNIQUE (document_version_id, trigger_type, channel, recipient_user_id);

CREATE INDEX idx_alert_status_channel ON alert (status, channel);
CREATE INDEX idx_notification_user_read_created ON notification (user_id, is_read, created_at DESC);
