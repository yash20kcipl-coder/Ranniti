-- Migration: Store epic_no on tenant_users for pending/auto-linked voter matching
-- Description: Allows saving a volunteer's Voter ID (epic_no) even before the voter record is imported, and auto-linking later.

ALTER TABLE tenant_users
  ADD COLUMN IF NOT EXISTS epic_no VARCHAR(30);

CREATE UNIQUE INDEX IF NOT EXISTS idx_tenant_users_epic_no_unique
  ON tenant_users(UPPER(epic_no))
  WHERE epic_no IS NOT NULL;
