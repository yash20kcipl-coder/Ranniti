CREATE TABLE IF NOT EXISTS user_booth_assignments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES tenant_users(id) ON DELETE CASCADE,
    booth_id UUID NOT NULL REFERENCES booths(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT unq_user_booth_assignment UNIQUE (user_id, booth_id)
);

CREATE INDEX IF NOT EXISTS idx_user_booth_assignments_user_id ON user_booth_assignments(user_id);
CREATE INDEX IF NOT EXISTS idx_user_booth_assignments_booth_id ON user_booth_assignments(booth_id);
