CREATE TABLE IF NOT EXISTS talukas (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    district_id UUID NOT NULL REFERENCES districts(id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT unq_taluka_district_name UNIQUE (district_id, name)
);

CREATE INDEX IF NOT EXISTS idx_talukas_district_id ON talukas(district_id);

CREATE UNIQUE INDEX IF NOT EXISTS uq_talukas_district_lower_name
    ON talukas (district_id, LOWER(TRIM(name)));
