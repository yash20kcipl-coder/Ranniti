-- Migration: Add migrated_to column to voters table
-- Description: Stores the destination/location where a shifted/migrated voter has gone.

ALTER TABLE voters ADD COLUMN IF NOT EXISTS migrated_to TEXT DEFAULT NULL;

CREATE INDEX IF NOT EXISTS idx_voters_status_shifted ON voters(status) WHERE LOWER(status) = 'shifted';
