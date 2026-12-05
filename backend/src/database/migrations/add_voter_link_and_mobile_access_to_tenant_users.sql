-- Migration: Add optional voter_id link and has_mobile_access flag to tenant_users
-- Description: Links volunteers to voters (via voters.id) and controls mobile app login access without affecting existing users.

ALTER TABLE tenant_users
  ADD COLUMN IF NOT EXISTS voter_id UUID REFERENCES voters(id) ON DELETE SET NULL;

ALTER TABLE tenant_users
  ADD COLUMN IF NOT EXISTS has_mobile_access BOOLEAN NOT NULL DEFAULT TRUE;

CREATE UNIQUE INDEX IF NOT EXISTS idx_tenant_users_voter_id_unique
  ON tenant_users(voter_id)
  WHERE voter_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_tenant_users_has_mobile_access
  ON tenant_users(has_mobile_access);
