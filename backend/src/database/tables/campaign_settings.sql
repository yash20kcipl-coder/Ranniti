CREATE TABLE IF NOT EXISTS campaign_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    -- Push Notification Credentials & Delivery
    fcm_project_id VARCHAR(100),
    fcm_client_email VARCHAR(255),
    fcm_private_key TEXT,
    fcm_server_key TEXT,
    apns_team_id VARCHAR(50),
    apns_key_id VARCHAR(50),
    apns_bundle_id VARCHAR(100),
    apns_auth_key TEXT,
    -- Campaign & Candidate Profile
    candidate_name VARCHAR(200),
    party_name VARCHAR(100),
    party_symbol_url TEXT,
    candidate_photo_url TEXT,
    polling_date DATE,
    election_type VARCHAR(50) DEFAULT 'Assembly',
    -- Field Worker App Rules
    field_rules JSONB NOT NULL DEFAULT '{
        "geofencingEnabled": true,
        "geofenceRadiusMeters": 200,
        "offlineSyncAllowed": true,
        "mandatoryMobile": false,
        "allowPhotoCapture": true
    }'::jsonb,
    survey_field_points JSONB NOT NULL DEFAULT '{
        "mobile_no": { "label": "Mobile Number", "points": 15, "category": "contact", "enabled": true, "requirePreviouslyEmpty": true },
        "party_id": { "label": "Party Leaning / Preference", "points": 20, "category": "political", "enabled": true, "requirePreviouslyEmpty": false },
        "is_family_influencer": { "label": "Family Influencer Tag", "points": 15, "category": "political", "enabled": true, "requirePreviouslyEmpty": false },
        "is_social_influencer": { "label": "Social Influencer Tag", "points": 15, "category": "political", "enabled": true, "requirePreviouslyEmpty": false },
        "caste_id": { "label": "Caste", "points": 10, "category": "demographic", "enabled": true, "requirePreviouslyEmpty": false },
        "subcaste_name": { "label": "Sub-Caste", "points": 5, "category": "demographic", "enabled": true, "requirePreviouslyEmpty": false },
        "religion_id": { "label": "Religion", "points": 5, "category": "demographic", "enabled": true, "requirePreviouslyEmpty": false },
        "profession": { "label": "Profession / Occupation", "points": 5, "category": "demographic", "enabled": true, "requirePreviouslyEmpty": false },
        "status": { "label": "Voter Shifted / Active Status", "points": 10, "category": "status", "enabled": true, "requirePreviouslyEmpty": false },
        "is_dead": { "label": "Deceased Marking (is_dead)", "points": 10, "category": "status", "enabled": true, "requirePreviouslyEmpty": false },
        "dob": { "label": "Date of Birth / Age Correction", "points": 5, "category": "demographic", "enabled": true, "requirePreviouslyEmpty": false },
        "full_address": { "label": "Full Residential Address", "points": 5, "category": "address", "enabled": true, "requirePreviouslyEmpty": false },
        "email": { "label": "Email Address", "points": 5, "category": "contact", "enabled": true, "requirePreviouslyEmpty": true },
        "blood_group": { "label": "Blood Group", "points": 3, "category": "profile", "enabled": true, "requirePreviouslyEmpty": false },
        "aadhaar_no": { "label": "Aadhaar Card Number", "points": 10, "category": "identification", "enabled": true, "requirePreviouslyEmpty": true },
        "pan_no": { "label": "PAN Card Number", "points": 10, "category": "identification", "enabled": true, "requirePreviouslyEmpty": true }
    }'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Keep existing DBs in sync when columns are added or removed
ALTER TABLE campaign_settings
    ADD COLUMN IF NOT EXISTS survey_field_points JSONB NOT NULL DEFAULT '{
        "mobile_no": { "label": "Mobile Number", "points": 15, "category": "contact", "enabled": true, "requirePreviouslyEmpty": true },
        "party_id": { "label": "Party Leaning / Preference", "points": 20, "category": "political", "enabled": true, "requirePreviouslyEmpty": false },
        "is_family_influencer": { "label": "Family Influencer Tag", "points": 15, "category": "political", "enabled": true, "requirePreviouslyEmpty": false },
        "is_social_influencer": { "label": "Social Influencer Tag", "points": 15, "category": "political", "enabled": true, "requirePreviouslyEmpty": false },
        "caste_id": { "label": "Caste", "points": 10, "category": "demographic", "enabled": true, "requirePreviouslyEmpty": false },
        "subcaste_name": { "label": "Sub-Caste", "points": 5, "category": "demographic", "enabled": true, "requirePreviouslyEmpty": false },
        "religion_id": { "label": "Religion", "points": 5, "category": "demographic", "enabled": true, "requirePreviouslyEmpty": false },
        "profession": { "label": "Profession / Occupation", "points": 5, "category": "demographic", "enabled": true, "requirePreviouslyEmpty": false },
        "status": { "label": "Voter Shifted / Active Status", "points": 10, "category": "status", "enabled": true, "requirePreviouslyEmpty": false },
        "is_dead": { "label": "Deceased Marking (is_dead)", "points": 10, "category": "status", "enabled": true, "requirePreviouslyEmpty": false },
        "dob": { "label": "Date of Birth / Age Correction", "points": 5, "category": "demographic", "enabled": true, "requirePreviouslyEmpty": false },
        "full_address": { "label": "Full Residential Address", "points": 5, "category": "address", "enabled": true, "requirePreviouslyEmpty": false },
        "email": { "label": "Email Address", "points": 5, "category": "contact", "enabled": true, "requirePreviouslyEmpty": true },
        "blood_group": { "label": "Blood Group", "points": 3, "category": "profile", "enabled": true, "requirePreviouslyEmpty": false },
        "aadhaar_no": { "label": "Aadhaar Card Number", "points": 10, "category": "identification", "enabled": true, "requirePreviouslyEmpty": true },
        "pan_no": { "label": "PAN Card Number", "points": 10, "category": "identification", "enabled": true, "requirePreviouslyEmpty": true }
    }'::jsonb;

