-- Migration: Add tags array column to voters table
-- Description: Supports multi-select campaign tags on voters (e.g., 'booth_team', 'village_leader').

ALTER TABLE voters ADD COLUMN IF NOT EXISTS tags TEXT[] NOT NULL DEFAULT '{}';

CREATE INDEX IF NOT EXISTS idx_voters_tags ON voters USING GIN (tags);
