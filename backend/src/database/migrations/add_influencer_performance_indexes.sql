-- Partial index to accelerate family influencer lookups in reports and lists
CREATE INDEX IF NOT EXISTS idx_voters_is_family_inf ON voters(id) WHERE is_family_influencer = TRUE;
