ALTER TABLE driver
    ADD COLUMN address TEXT;

ALTER TABLE vehicle
    ALTER COLUMN capacity_tons DROP NOT NULL;
