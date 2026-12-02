INSERT INTO document_type (id, name, owner_category, no_expiry, is_mandatory, is_system)
VALUES ('a1b2c3d4-0003-4000-8000-000000000003', 'Road Tax', 'VEHICLE', FALSE, TRUE, TRUE)
ON CONFLICT (name, owner_category) DO NOTHING;

UPDATE document_type
SET is_mandatory = TRUE
WHERE (owner_category = 'VEHICLE' AND name IN ('Registration Certificate (RC)', 'Insurance', 'PUC', 'Fitness Certificate', 'Permit', 'Road Tax'))
   OR (owner_category = 'DRIVER' AND name = 'Driving Licence')
   OR (owner_category = 'COMPANY' AND name IN ('GST Certificate', 'Transport Licence'));
