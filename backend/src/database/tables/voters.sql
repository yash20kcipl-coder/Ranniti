CREATE EXTENSION IF NOT EXISTS "pg_trgm";

CREATE TABLE IF NOT EXISTS voters (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    epic_no VARCHAR(30) UNIQUE NOT NULL,
    state_id UUID REFERENCES states(id) ON DELETE SET NULL,
    district_id UUID REFERENCES districts(id) ON DELETE SET NULL,
    pc_id UUID REFERENCES parliamentary_constituencies(id) ON DELETE SET NULL,
    ac_id UUID REFERENCES assembly_constituencies(id) ON DELETE SET NULL,
    booth_id UUID REFERENCES booths(id) ON DELETE SET NULL,
    booth_number INTEGER,
    ward_id UUID REFERENCES wards(id) ON DELETE SET NULL,
    village_id UUID REFERENCES villages(id) ON DELETE SET NULL,
    serial_no INT,
    section_no INT,
    house_no VARCHAR(100),

    -- Names (Dual Language: Local & English)
    first_name TEXT,
    eng_first_name TEXT,
    middle_name TEXT,
    eng_middle_name TEXT,
    surname TEXT,
    eng_surname TEXT,
    relation VARCHAR(100),
    guardian_name TEXT,

    -- Personal & Identification
    gender VARCHAR(10),
    dob DATE,
    age INT,
    mobile_no VARCHAR(15),
    email VARCHAR(150),
    aadhaar_no VARCHAR(20),
    pan_no VARCHAR(20),

    -- Profession & Demographics
    profession_type VARCHAR(100),
    profession VARCHAR(100),
    religion_id UUID REFERENCES religions(id) ON DELETE SET NULL,
    caste_id UUID REFERENCES castes(id) ON DELETE SET NULL,
    subcaste_name TEXT,

    -- Extended Profile & Campaign Overlays
    status VARCHAR(20) DEFAULT 'Active',
    migrated_to TEXT DEFAULT NULL,
    is_dead BOOLEAN DEFAULT FALSE,
    blood_group VARCHAR(10),
    avatar VARCHAR(255),
    taluka TEXT,
    village TEXT,
    full_address TEXT,
    voter_address TEXT,
    party_id UUID REFERENCES parties(id) ON DELETE SET NULL,
    tags TEXT[] NOT NULL DEFAULT '{}',
    is_family_influencer BOOLEAN DEFAULT FALSE,
    is_social_influencer BOOLEAN DEFAULT FALSE,
    is_ac_social_influencer BOOLEAN DEFAULT FALSE,
    social_influencer_scope VARCHAR(10) DEFAULT NULL,
    family_id VARCHAR(50),
    family_influencer_id UUID REFERENCES voters(id) ON DELETE SET NULL,
    social_influencer_id UUID REFERENCES voters(id) ON DELETE SET NULL,
    external_social_influencer_id UUID REFERENCES external_influencers(id) ON DELETE SET NULL,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Keep existing DBs in sync when columns are added or removed
ALTER TABLE voters
    ADD COLUMN IF NOT EXISTS relation VARCHAR(100),
    ADD COLUMN IF NOT EXISTS guardian_name TEXT,
    ADD COLUMN IF NOT EXISTS booth_number INTEGER,
    ADD COLUMN IF NOT EXISTS is_ac_social_influencer BOOLEAN DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS social_influencer_scope VARCHAR(10) DEFAULT NULL,
    ADD COLUMN IF NOT EXISTS tags TEXT[] NOT NULL DEFAULT '{}',
    ADD COLUMN IF NOT EXISTS migrated_to TEXT DEFAULT NULL,
    ADD COLUMN IF NOT EXISTS external_social_influencer_id UUID REFERENCES external_influencers(id) ON DELETE SET NULL;

-- Widen legacy VARCHAR name/location columns to TEXT only when needed
DO $$
DECLARE
    col_name TEXT;
BEGIN
    FOREACH col_name IN ARRAY ARRAY[
        'first_name', 'eng_first_name', 'middle_name', 'eng_middle_name',
        'surname', 'eng_surname', 'guardian_name', 'subcaste_name',
        'taluka', 'village'
    ] LOOP
        IF EXISTS (
            SELECT 1
            FROM information_schema.columns
            WHERE table_schema = 'public'
              AND table_name = 'voters'
              AND column_name = col_name
              AND data_type <> 'text'
        ) THEN
            EXECUTE format('ALTER TABLE voters ALTER COLUMN %I TYPE TEXT', col_name);
        END IF;
    END LOOP;
END $$;

-- Keep voters.booth_number automatically synced on voter insert/update
CREATE OR REPLACE FUNCTION sync_voter_booth_number()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.booth_id IS NULL THEN
        NEW.booth_number := NULL;
    ELSIF TG_OP = 'INSERT' AND NEW.booth_number IS NULL THEN
        SELECT booth_number INTO NEW.booth_number FROM booths WHERE id = NEW.booth_id;
    ELSIF TG_OP = 'UPDATE' AND (NEW.booth_id IS DISTINCT FROM OLD.booth_id OR NEW.booth_number IS NULL) THEN
        SELECT booth_number INTO NEW.booth_number FROM booths WHERE id = NEW.booth_id;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_trigger WHERE tgname = 'trg_voters_sync_booth_number'
    ) THEN
        CREATE TRIGGER trg_voters_sync_booth_number
        BEFORE INSERT OR UPDATE OF booth_id ON voters
        FOR EACH ROW
        EXECUTE FUNCTION sync_voter_booth_number();
    END IF;
END $$;

-- Propagate booth_number changes from booths to voters
CREATE OR REPLACE FUNCTION propagate_booth_number_to_voters()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.booth_number IS DISTINCT FROM OLD.booth_number THEN
        UPDATE voters
        SET booth_number = NEW.booth_number
        WHERE booth_id = NEW.id
          AND booth_number IS DISTINCT FROM NEW.booth_number;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_trigger WHERE tgname = 'trg_booths_propagate_booth_number'
    ) THEN
        CREATE TRIGGER trg_booths_propagate_booth_number
        AFTER UPDATE OF booth_number ON booths
        FOR EACH ROW
        EXECUTE FUNCTION propagate_booth_number_to_voters();
    END IF;
END $$;

-- Core B-tree, functional, partial, and array indexes
-- Note: Heavy GIN Trigram Search Indexes are deferred to VoterProvisionService.buildSearchIndexes
-- to prevent initial schema / bulk-ingestion statement timeouts.
CREATE UNIQUE INDEX IF NOT EXISTS idx_voters_epic_no ON voters(epic_no);
CREATE INDEX IF NOT EXISTS idx_voters_booth_serial ON voters(booth_id, serial_no);
CREATE INDEX IF NOT EXISTS idx_voters_booth_serial_id ON voters (booth_id, serial_no ASC NULLS LAST, id ASC);
CREATE INDEX IF NOT EXISTS idx_voters_booth_num_serial_id ON voters (booth_number ASC NULLS LAST, serial_no ASC NULLS LAST, id ASC);
CREATE INDEX IF NOT EXISTS idx_voters_ac_booth_num_serial_id ON voters (ac_id, booth_number ASC NULLS LAST, serial_no ASC NULLS LAST, id ASC);
CREATE INDEX IF NOT EXISTS idx_voters_state_id ON voters(state_id);
CREATE INDEX IF NOT EXISTS idx_voters_district_id ON voters(district_id);
CREATE INDEX IF NOT EXISTS idx_voters_pc_id ON voters(pc_id);
CREATE INDEX IF NOT EXISTS idx_voters_ac_id ON voters(ac_id);
CREATE INDEX IF NOT EXISTS idx_voters_ward_id ON voters(ward_id);
CREATE INDEX IF NOT EXISTS idx_voters_village_id ON voters(village_id);
CREATE INDEX IF NOT EXISTS idx_voters_religion_id ON voters(religion_id);
CREATE INDEX IF NOT EXISTS idx_voters_caste_id ON voters(caste_id);
CREATE INDEX IF NOT EXISTS idx_voters_status ON voters(status);
CREATE INDEX IF NOT EXISTS idx_voters_status_shifted ON voters(status) WHERE LOWER(status) = 'shifted';
CREATE INDEX IF NOT EXISTS idx_voters_is_dead ON voters(is_dead);
CREATE INDEX IF NOT EXISTS idx_voters_party_id ON voters(party_id);
CREATE INDEX IF NOT EXISTS idx_voters_blood_group ON voters(blood_group);
CREATE INDEX IF NOT EXISTS idx_voters_gender ON voters(gender);
CREATE INDEX IF NOT EXISTS idx_voters_age ON voters(age);
CREATE INDEX IF NOT EXISTS idx_voters_section_no ON voters(section_no);
CREATE INDEX IF NOT EXISTS idx_voters_created_at ON voters(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_voters_booth_house ON voters(booth_id, house_no);
CREATE INDEX IF NOT EXISTS idx_voters_family_inf ON voters(family_influencer_id);
CREATE INDEX IF NOT EXISTS idx_voters_social_inf ON voters(social_influencer_id);
CREATE INDEX IF NOT EXISTS idx_voters_ac_social_inf ON voters(is_ac_social_influencer) WHERE is_ac_social_influencer = TRUE;
CREATE INDEX IF NOT EXISTS idx_voters_social_inf_scope ON voters(social_influencer_scope) WHERE social_influencer_scope IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_voters_is_family_inf ON voters(id) WHERE is_family_influencer = TRUE;
CREATE INDEX IF NOT EXISTS idx_voters_external_social_inf ON voters(external_social_influencer_id) WHERE external_social_influencer_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_voters_family_id ON voters(family_id);
CREATE INDEX IF NOT EXISTS idx_voters_booth_family_id ON voters(booth_id, family_id);
CREATE INDEX IF NOT EXISTS idx_voters_relation ON voters(relation);
CREATE INDEX IF NOT EXISTS idx_voters_guardian_name ON voters(guardian_name);
CREATE INDEX IF NOT EXISTS idx_voters_ac_id_id ON voters(ac_id, id);
CREATE INDEX IF NOT EXISTS idx_voters_tags ON voters USING GIN (tags);
CREATE INDEX IF NOT EXISTS idx_voters_alive_ac_party ON voters (ac_id, party_id) WHERE is_dead IS NOT TRUE;
CREATE INDEX IF NOT EXISTS idx_voters_alive_pc_party ON voters (pc_id, party_id) WHERE is_dead IS NOT TRUE;

-- Specialized Functional Indexes for Fast Phone Contact Matching
CREATE INDEX IF NOT EXISTS idx_voters_clean_mobile_10
    ON voters (RIGHT(REGEXP_REPLACE(mobile_no, '\D', '', 'g'), 10))
    WHERE mobile_no IS NOT NULL AND LENGTH(REGEXP_REPLACE(mobile_no, '\D', '', 'g')) >= 10;

CREATE INDEX IF NOT EXISTS idx_voters_booth_clean_mobile_10
    ON voters (booth_id, RIGHT(REGEXP_REPLACE(mobile_no, '\D', '', 'g'), 10))
    WHERE mobile_no IS NOT NULL;
