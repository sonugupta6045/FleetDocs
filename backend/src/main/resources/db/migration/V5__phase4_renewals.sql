ALTER TABLE document_version
    ADD COLUMN superseded_at TIMESTAMPTZ,
    ADD COLUMN renewal_gap_days INTEGER;
