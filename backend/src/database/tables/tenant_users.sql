CREATE TABLE IF NOT EXISTS tenant_users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    mpin_hash VARCHAR(255) DEFAULT NULL,
    role VARCHAR(50) NOT NULL,
    role_name VARCHAR(100),
    mobile VARCHAR(15),
    avatar VARCHAR(500),
    status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'suspended')),
    tenant_db_name VARCHAR(150),
    parent_leader_id UUID REFERENCES tenant_users(id) ON DELETE SET NULL,
    assigned_ac_id UUID,
    accessible_tabs JSONB DEFAULT NULL,
    voter_id UUID REFERENCES voters(id) ON DELETE SET NULL,
    epic_no VARCHAR(30),
    has_mobile_access BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Keep existing DBs in sync when columns are added
ALTER TABLE tenant_users
    ADD COLUMN IF NOT EXISTS mpin_hash VARCHAR(255) DEFAULT NULL,
    ADD COLUMN IF NOT EXISTS voter_id UUID REFERENCES voters(id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS has_mobile_access BOOLEAN NOT NULL DEFAULT TRUE,
    ADD COLUMN IF NOT EXISTS epic_no VARCHAR(30);

-- Drop legacy role check and widen role column only if needed
ALTER TABLE tenant_users DROP CONSTRAINT IF EXISTS tenant_users_role_check;

DO $$
BEGIN
    IF EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'tenant_users'
          AND column_name = 'role'
          AND (character_maximum_length IS NOT NULL AND character_maximum_length < 50)
    ) THEN
        ALTER TABLE tenant_users ALTER COLUMN role TYPE VARCHAR(50);
    END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_tenant_users_email ON tenant_users (email);
CREATE INDEX IF NOT EXISTS idx_tenant_users_mobile ON tenant_users (mobile);
CREATE INDEX IF NOT EXISTS idx_tenant_users_role ON tenant_users (role);
CREATE INDEX IF NOT EXISTS idx_tenant_users_parent_leader_id ON tenant_users (parent_leader_id);
CREATE INDEX IF NOT EXISTS idx_tenant_users_assigned_ac_id ON tenant_users (assigned_ac_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_tenant_users_voter_id_unique ON tenant_users(voter_id) WHERE voter_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_tenant_users_has_mobile_access ON tenant_users(has_mobile_access);
CREATE UNIQUE INDEX IF NOT EXISTS idx_tenant_users_epic_no_unique ON tenant_users(UPPER(epic_no)) WHERE epic_no IS NOT NULL;
