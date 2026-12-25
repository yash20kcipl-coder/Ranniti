CREATE TABLE IF NOT EXISTS booths (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    ac_id UUID NOT NULL REFERENCES assembly_constituencies(id) ON DELETE CASCADE,
    ward_id UUID REFERENCES wards(id) ON DELETE SET NULL,
    village_id UUID REFERENCES villages(id) ON DELETE SET NULL,
    booth_number INTEGER NOT NULL,
    name VARCHAR(255) NOT NULL,
    location_building TEXT,
    total_voters INTEGER DEFAULT 0,
    male_count INTEGER NOT NULL DEFAULT 0,
    female_count INTEGER NOT NULL DEFAULT 0,
    other_count INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT unq_booth_ac_number UNIQUE (ac_id, booth_number)
);

ALTER TABLE booths
    ADD COLUMN IF NOT EXISTS male_count INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS female_count INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS other_count INTEGER NOT NULL DEFAULT 0;

CREATE INDEX IF NOT EXISTS idx_booths_ac_id ON booths(ac_id);
CREATE INDEX IF NOT EXISTS idx_booths_ward_id ON booths(ward_id);
CREATE INDEX IF NOT EXISTS idx_booths_village_id ON booths(village_id);
