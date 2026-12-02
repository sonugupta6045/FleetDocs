CREATE INDEX IF NOT EXISTS idx_vehicle_active_not_deleted
    ON vehicle (is_active)
    WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_driver_active_not_deleted
    ON driver (is_active)
    WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_company_active_not_deleted
    ON company (is_active)
    WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_document_vehicle_active
    ON document (vehicle_id)
    WHERE deleted_at IS NULL AND vehicle_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_document_driver_active
    ON document (driver_id)
    WHERE deleted_at IS NULL AND driver_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_document_company_active
    ON document (company_id)
    WHERE deleted_at IS NULL AND company_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_document_version_current_expiry
    ON document_version (expiry_date)
    WHERE is_current = TRUE;

CREATE INDEX IF NOT EXISTS idx_document_version_doc_current
    ON document_version (document_id)
    WHERE is_current = TRUE;

CREATE INDEX IF NOT EXISTS idx_alert_status_scheduled_for
    ON alert (status, scheduled_for);
