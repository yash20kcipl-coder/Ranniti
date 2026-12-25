CREATE TABLE IF NOT EXISTS parties (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(150) NOT NULL UNIQUE,
    abbreviation VARCHAR(20) NOT NULL,
    symbol_logo VARCHAR(500),
    alliance VARCHAR(100),
    color VARCHAR(50),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE parties
    ADD COLUMN IF NOT EXISTS color VARCHAR(50);

CREATE UNIQUE INDEX IF NOT EXISTS uq_parties_lower_name
    ON parties (LOWER(TRIM(name)));

CREATE UNIQUE INDEX IF NOT EXISTS uq_parties_lower_abbreviation
    ON parties (LOWER(TRIM(abbreviation)))
    WHERE abbreviation IS NOT NULL AND TRIM(abbreviation) != '';
