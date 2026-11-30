-- Add assigned political party IDs array to tenants table (Master DB)
ALTER TABLE tenants
  ADD COLUMN IF NOT EXISTS party_ids UUID[] NOT NULL DEFAULT '{}';
