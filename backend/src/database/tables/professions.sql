CREATE TABLE IF NOT EXISTS professions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    category_id UUID NOT NULL REFERENCES profession_categories(id) ON DELETE CASCADE,
    name VARCHAR(150) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT unq_profession_category_name UNIQUE (category_id, name)
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_professions_category_lower_name
    ON professions (category_id, LOWER(TRIM(name)));

CREATE INDEX IF NOT EXISTS idx_professions_category_id ON professions(category_id);
