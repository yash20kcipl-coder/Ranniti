CREATE TABLE IF NOT EXISTS villages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    taluka_id UUID NOT NULL REFERENCES talukas(id) ON DELETE CASCADE,
    name VARCHAR(150) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT unq_village_taluka_name UNIQUE (taluka_id, name)
);

CREATE INDEX IF NOT EXISTS idx_villages_taluka_id ON villages(taluka_id);

CREATE UNIQUE INDEX IF NOT EXISTS uq_villages_taluka_lower_name
    ON villages (taluka_id, LOWER(TRIM(name)));
