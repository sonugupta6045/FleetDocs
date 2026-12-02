UPDATE document_type
SET is_mandatory = FALSE
WHERE name = 'Medical Fitness' AND owner_category = 'DRIVER';

INSERT INTO document_type (id, name, owner_category, no_expiry, is_mandatory, is_system)
VALUES
    ('a1b2c3d4-0001-4000-8000-000000000001', 'Aadhaar Card', 'DRIVER', TRUE, FALSE, TRUE),
    ('a1b2c3d4-0002-4000-8000-000000000002', 'PAN Card', 'DRIVER', TRUE, FALSE, TRUE)
ON CONFLICT (name, owner_category) DO NOTHING;
