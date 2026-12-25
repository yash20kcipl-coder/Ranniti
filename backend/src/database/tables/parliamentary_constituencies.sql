CREATE TABLE IF NOT EXISTS parliamentary_constituencies (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    state_id UUID NOT NULL REFERENCES states(id) ON DELETE CASCADE,
    pc_number INTEGER NOT NULL,
    name VARCHAR(150) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT unq_pc_state_number UNIQUE (state_id, pc_number)
);

CREATE INDEX IF NOT EXISTS idx_pcs_state_id ON parliamentary_constituencies(state_id);
