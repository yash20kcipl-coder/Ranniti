CREATE TABLE IF NOT EXISTS districts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    state_id UUID NOT NULL REFERENCES states(id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT unq_district_state_name UNIQUE (state_id, name)
);

CREATE INDEX IF NOT EXISTS idx_districts_state_id ON districts(state_id);

CREATE UNIQUE INDEX IF NOT EXISTS uq_districts_state_lower_name
    ON districts (state_id, LOWER(TRIM(name)));
