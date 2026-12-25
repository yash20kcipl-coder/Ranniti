CREATE TABLE IF NOT EXISTS external_influencers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    mobile_no VARCHAR(20) NOT NULL,
    booth_id UUID REFERENCES booths(id) ON DELETE SET NULL,
    social_influencer_scope VARCHAR(10) NOT NULL DEFAULT 'booth',
    profession VARCHAR(150),
    notes TEXT,
    created_by UUID,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_external_influencers_booth_id ON external_influencers(booth_id);
CREATE INDEX IF NOT EXISTS idx_external_influencers_mobile_no ON external_influencers(mobile_no);
CREATE INDEX IF NOT EXISTS idx_external_influencers_name ON external_influencers(name);
