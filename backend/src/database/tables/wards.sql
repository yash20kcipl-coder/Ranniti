CREATE TABLE IF NOT EXISTS wards (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    ac_id UUID NOT NULL REFERENCES assembly_constituencies(id) ON DELETE CASCADE,
    ward_number INTEGER NOT NULL,
    name VARCHAR(150) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT unq_ward_ac_number UNIQUE (ac_id, ward_number)
);

CREATE INDEX IF NOT EXISTS idx_wards_ac_id ON wards(ac_id);
