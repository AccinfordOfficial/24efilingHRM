-- Recruitment Module Schema

-- 1. Job Openings
CREATE TABLE IF NOT EXISTS job_openings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title TEXT NOT NULL,
    department TEXT NOT NULL,
    location TEXT NOT NULL,
    type TEXT NOT NULL CHECK (type IN ('Full-time', 'Part-time', 'Contract', 'Internship')),
    description TEXT,
    requirements TEXT,
    status TEXT NOT NULL CHECK (status IN ('Open', 'Closed', 'Draft')) DEFAULT 'Open',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- 2. Candidates
CREATE TABLE IF NOT EXISTS candidates (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    job_id UUID REFERENCES job_openings(id) ON DELETE CASCADE,
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT,
    resume_url TEXT,
    source TEXT, -- e.g. LinkedIn, Referral, Website
    stage TEXT NOT NULL CHECK (stage IN ('Applied', 'Screening', 'Interview', 'Offer', 'Hired', 'Rejected')) DEFAULT 'Applied',
    rating INTEGER CHECK (rating >= 1 AND rating <= 5),
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 3. Interviews
CREATE TABLE IF NOT EXISTS interviews (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    candidate_id UUID REFERENCES candidates(id) ON DELETE CASCADE,
    interviewer_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
    scheduled_at TIMESTAMP WITH TIME ZONE NOT NULL,
    duration_minutes INTEGER DEFAULT 30,
    mode TEXT CHECK (mode IN ('Remote', 'In-person', 'Phone')),
    meeting_link TEXT,
    notes TEXT,
    status TEXT CHECK (status IN ('Scheduled', 'Completed', 'Cancelled', 'No-show')) DEFAULT 'Scheduled',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable RLS
ALTER TABLE job_openings ENABLE ROW LEVEL SECURITY;
ALTER TABLE candidates ENABLE ROW LEVEL SECURITY;
ALTER TABLE interviews ENABLE ROW LEVEL SECURITY;

-- Policies (Permissive for Admin for now)
-- Drop existing policies to avoid "already exists" error
DROP POLICY IF EXISTS "Allow authenticated full access job_openings" ON job_openings;
DROP POLICY IF EXISTS "Allow authenticated full access candidates" ON candidates;
DROP POLICY IF EXISTS "Allow authenticated full access interviews" ON interviews;

-- Job Openings
CREATE POLICY "Allow authenticated full access job_openings" ON job_openings
    FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Candidates
CREATE POLICY "Allow authenticated full access candidates" ON candidates
    FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Interviews
CREATE POLICY "Allow authenticated full access interviews" ON interviews
    FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_candidates_job_id ON candidates(job_id);
CREATE INDEX IF NOT EXISTS idx_candidates_stage ON candidates(stage);
CREATE INDEX IF NOT EXISTS idx_interviews_candidate_id ON interviews(candidate_id);

SELECT 'Recruitment schema updated successfully' as result;
