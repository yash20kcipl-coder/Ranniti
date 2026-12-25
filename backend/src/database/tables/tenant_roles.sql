CREATE TABLE IF NOT EXISTS tenant_roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    role_name VARCHAR(100) NOT NULL UNIQUE,
    description TEXT,
    allowed_tabs JSONB NOT NULL DEFAULT '{
        "web_tabs": ["dashboard", "voter_directory", "master_data"],
        "master_sub_tabs": ["acs", "wards", "booths"],
        "mobile_modules": ["voter_search", "family_tree", "survey"]
    }'::jsonb,
    is_active BOOLEAN NOT NULL DEFAULT true,
    is_default BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
