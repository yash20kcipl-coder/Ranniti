-- Migration: Drop unused target_votes and total_voters_snapshot columns from elections
ALTER TABLE elections
  DROP COLUMN IF EXISTS total_voters_snapshot,
  DROP COLUMN IF EXISTS target_votes;
