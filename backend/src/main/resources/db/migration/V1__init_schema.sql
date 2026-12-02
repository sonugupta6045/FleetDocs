CREATE TABLE app_user (
    id UUID PRIMARY KEY,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(255) NOT NULL,
    role VARCHAR(32) NOT NULL CHECK (role IN ('ADMIN', 'USER')),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE vehicle (
    id UUID PRIMARY KEY,
    vehicle_number VARCHAR(32) NOT NULL,
    vehicle_type VARCHAR(64) NOT NULL,
    capacity_tons NUMERIC(5, 1) NOT NULL CHECK (capacity_tons >= 0.1 AND capacity_tons <= 100.0),
    make_model VARCHAR(128),
    year INTEGER,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

CREATE UNIQUE INDEX uq_vehicle_number_active
    ON vehicle (vehicle_number)
    WHERE deleted_at IS NULL;

CREATE TABLE driver (
    id UUID PRIMARY KEY,
    full_name VARCHAR(255) NOT NULL,
    phone VARCHAR(16),
    license_number VARCHAR(64),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

CREATE TABLE company (
    id UUID PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    gst_number VARCHAR(15),
    contact_name VARCHAR(255),
    phone VARCHAR(16),
    email VARCHAR(255),
    address TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

CREATE TABLE document_type (
    id UUID PRIMARY KEY,
    name VARCHAR(128) NOT NULL,
    owner_category VARCHAR(32) NOT NULL CHECK (owner_category IN ('VEHICLE', 'DRIVER', 'COMPANY')),
    no_expiry BOOLEAN NOT NULL DEFAULT FALSE,
    reminder_days INTEGER[] NOT NULL DEFAULT ARRAY[30, 15, 7, 1],
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    is_system BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_document_type_name_category UNIQUE (name, owner_category)
);

CREATE TABLE document (
    id UUID PRIMARY KEY,
    document_type_id UUID NOT NULL REFERENCES document_type(id),
    vehicle_id UUID REFERENCES vehicle(id),
    driver_id UUID REFERENCES driver(id),
    company_id UUID REFERENCES company(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    CONSTRAINT chk_document_single_owner CHECK (
        ((vehicle_id IS NOT NULL)::int + (driver_id IS NOT NULL)::int + (company_id IS NOT NULL)::int) = 1
    )
);

CREATE TABLE document_version (
    id UUID PRIMARY KEY,
    document_id UUID NOT NULL REFERENCES document(id),
    version_number INTEGER NOT NULL,
    issue_date DATE,
    expiry_date DATE,
    file_key VARCHAR(512) NOT NULL,
    file_name VARCHAR(255) NOT NULL,
    content_type VARCHAR(128) NOT NULL,
    file_size_bytes BIGINT NOT NULL,
    sha256_hash VARCHAR(64) NOT NULL,
    is_current BOOLEAN NOT NULL DEFAULT TRUE,
    notes TEXT,
    created_by UUID REFERENCES app_user(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_document_version_dates CHECK (
        expiry_date IS NULL OR issue_date IS NULL OR expiry_date >= issue_date
    )
);

CREATE TABLE alert (
    id UUID PRIMARY KEY,
    document_version_id UUID NOT NULL REFERENCES document_version(id),
    trigger_type VARCHAR(32) NOT NULL,
    channel VARCHAR(32) NOT NULL,
    recipient_user_id UUID REFERENCES app_user(id),
    status VARCHAR(32) NOT NULL,
    retry_count INTEGER NOT NULL DEFAULT 0,
    scheduled_for TIMESTAMPTZ NOT NULL,
    sent_at TIMESTAMPTZ,
    error_message TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_alert_version_trigger_channel UNIQUE (document_version_id, trigger_type, channel)
);

CREATE TABLE notification (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES app_user(id),
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    link VARCHAR(512),
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE audit_log (
    id UUID PRIMARY KEY,
    actor_user_id UUID REFERENCES app_user(id),
    action VARCHAR(64) NOT NULL,
    entity_type VARCHAR(64) NOT NULL,
    entity_id UUID NOT NULL,
    before_json JSONB,
    after_json JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE scheduler_run (
    id UUID PRIMARY KEY,
    job_name VARCHAR(128) NOT NULL,
    started_at TIMESTAMPTZ NOT NULL,
    finished_at TIMESTAMPTZ,
    status VARCHAR(32) NOT NULL,
    alerts_created INTEGER NOT NULL DEFAULT 0,
    emails_sent INTEGER NOT NULL DEFAULT 0,
    error_message TEXT
);

CREATE TABLE shedlock (
    name VARCHAR(64) PRIMARY KEY,
    lock_until TIMESTAMPTZ NOT NULL,
    locked_at TIMESTAMPTZ NOT NULL,
    locked_by VARCHAR(255) NOT NULL
);
