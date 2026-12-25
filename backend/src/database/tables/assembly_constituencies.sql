CREATE TABLE IF NOT EXISTS assembly_constituencies (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    pc_id UUID NOT NULL REFERENCES parliamentary_constituencies(id) ON DELETE CASCADE,
    district_id UUID REFERENCES districts(id) ON DELETE SET NULL,
    ac_number INTEGER NOT NULL,
    name VARCHAR(150) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT unq_ac_pc_number UNIQUE (pc_id, ac_number)
);

CREATE INDEX IF NOT EXISTS idx_acs_pc_id ON assembly_constituencies(pc_id);
CREATE INDEX IF NOT EXISTS idx_acs_district_id ON assembly_constituencies(district_id);
