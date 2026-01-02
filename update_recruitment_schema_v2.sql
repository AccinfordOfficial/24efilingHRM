-- Comprehensive Recruitment Update Script
-- Aligns schema with detailed requirements

-- 1. Update Candidates Table with new fields
ALTER TABLE candidates ADD COLUMN IF NOT EXISTS assigned_to UUID REFERENCES profiles(id);
ALTER TABLE candidates ADD COLUMN IF NOT EXISTS cover_letter TEXT;
ALTER TABLE candidates ADD COLUMN IF NOT EXISTS expected_salary NUMERIC;
ALTER TABLE candidates ADD COLUMN IF NOT EXISTS available_from DATE;
ALTER TABLE candidates ADD COLUMN IF NOT EXISTS tags TEXT[];
ALTER TABLE candidates ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now());

-- 2. Create Candidate History (Audit Log)
CREATE TABLE IF NOT EXISTS candidate_history (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    candidate_id UUID REFERENCES candidates(id) ON DELETE CASCADE,
    changed_by UUID REFERENCES profiles(id),
    change_type TEXT NOT NULL, -- 'stage_change', 'note_added', 'interview_scheduled', 'detail_update'
    from_value TEXT,
    to_value TEXT,
    comment TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 3. Create Offers Table
CREATE TABLE IF NOT EXISTS offers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    candidate_id UUID REFERENCES candidates(id) ON DELETE CASCADE,
    created_by UUID REFERENCES profiles(id),
    position_title TEXT,
    salary NUMERIC,
    joining_date DATE,
    probation_period TEXT, -- e.g. "3 months"
    status TEXT CHECK (status IN ('Draft', 'Sent', 'Accepted', 'Rejected')) DEFAULT 'Draft',
    offer_letter_url TEXT,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- 4. Enable RLS
ALTER TABLE candidate_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE offers ENABLE ROW LEVEL SECURITY;

-- 5. Policies (Admin Full Access)

-- History Policies
DROP POLICY IF EXISTS "History access" ON candidate_history;
CREATE POLICY "History access" ON candidate_history
    FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Offer Policies
DROP POLICY IF EXISTS "Offer access" ON offers;
CREATE POLICY "Offer access" ON offers
    FOR ALL TO authenticated USING (true) WITH CHECK (true);

SELECT 'Recruitment schema updated to v2' as result;
