-- Migration: Create external_influencers table for out-of-AC / non-voter social influencers
-- Description: Stores external influencers (name + mobile_no + target booth/scope) and links voters via external_social_influencer_id.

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

ALTER TABLE voters ADD COLUMN IF NOT EXISTS external_social_influencer_id UUID REFERENCES external_influencers(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS idx_voters_external_social_inf ON voters(external_social_influencer_id) WHERE external_social_influencer_id IS NOT NULL;
