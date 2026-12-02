ALTER TABLE document_type
    ADD COLUMN is_mandatory BOOLEAN NOT NULL DEFAULT FALSE;

CREATE TABLE app_settings (
    id VARCHAR(64) PRIMARY KEY,
    default_reminder_days INTEGER[] NOT NULL DEFAULT ARRAY[30, 15, 7, 1],
    daily_summary_time VARCHAR(5) NOT NULL DEFAULT '08:00',
    quiet_hours_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    quiet_hours_start VARCHAR(5) NOT NULL DEFAULT '08:00',
    quiet_hours_end VARCHAR(5) NOT NULL DEFAULT '20:00',
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO app_settings (id, default_reminder_days, daily_summary_time, quiet_hours_enabled, quiet_hours_start, quiet_hours_end)
VALUES ('GLOBAL', ARRAY[30, 15, 7, 1], '08:00', TRUE, '08:00', '20:00')
ON CONFLICT (id) DO NOTHING;

CREATE TABLE user_invite_token (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES app_user(id),
    token_hash VARCHAR(64) NOT NULL UNIQUE,
    expires_at TIMESTAMPTZ NOT NULL,
    used_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
