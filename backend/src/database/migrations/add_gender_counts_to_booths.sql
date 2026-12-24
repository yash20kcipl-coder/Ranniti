-- Migration: Add pre-aggregated gender count columns to booths table
-- Description: Stores male_count, female_count, and other_count alongside total_voters on booths
-- to eliminate live full-table voter scans on /mobile/booths.

ALTER TABLE booths
  ADD COLUMN IF NOT EXISTS male_count INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS female_count INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS other_count INTEGER NOT NULL DEFAULT 0;

-- Backfill pre-aggregated counts from existing voters in a single pass
UPDATE booths b
SET total_voters = COALESCE(sub.total_voters, 0),
    male_count = COALESCE(sub.male_count, 0),
    female_count = COALESCE(sub.female_count, 0),
    other_count = COALESCE(sub.other_count, 0),
    updated_at = NOW()
FROM (
  SELECT
    b2.id AS booth_id,
    COUNT(v.id)::int AS total_voters,
    COUNT(*) FILTER (WHERE LOWER(v.gender) IN ('male', 'm'))::int AS male_count,
    COUNT(*) FILTER (WHERE LOWER(v.gender) IN ('female', 'f'))::int AS female_count,
    COUNT(*) FILTER (WHERE v.gender IS NOT NULL AND LOWER(v.gender) NOT IN ('male', 'm', 'female', 'f'))::int AS other_count
  FROM booths b2
  LEFT JOIN voters v ON v.booth_id = b2.id
  GROUP BY b2.id
) sub
WHERE b.id = sub.booth_id;
