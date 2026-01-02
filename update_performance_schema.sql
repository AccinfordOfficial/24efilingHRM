-- Enhance Performance Schema for Employee Portal

-- 1. Add progress column to performance_goals
ALTER TABLE performance_goals ADD COLUMN IF NOT EXISTS progress INTEGER DEFAULT 0 CHECK (progress >= 0 AND progress <= 100);
ALTER TABLE performance_goals ADD COLUMN IF NOT EXISTS weightage NUMERIC(5,2) DEFAULT 0; -- Ensure naming consistency

-- 2. General Feedback Table (Continuous Feedback)
CREATE TABLE IF NOT EXISTS performance_feedback (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    employee_id UUID REFERENCES profiles(id) NOT NULL,
    reviewer_id UUID REFERENCES profiles(id) NOT NULL,
    cycle_id UUID REFERENCES performance_cycles(id), -- Optional, can be continuous
    message TEXT NOT NULL,
    category TEXT DEFAULT 'General', -- 'General', 'Praise', 'Improvement'
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 3. Enhance Performance Reviews for General Assessment
ALTER TABLE performance_reviews ADD COLUMN IF NOT EXISTS cycle_id UUID REFERENCES performance_cycles(id);
ALTER TABLE performance_reviews ADD COLUMN IF NOT EXISTS employee_id UUID REFERENCES profiles(id);
ALTER TABLE performance_reviews ALTER COLUMN goal_id DROP NOT NULL;
ALTER TABLE performance_reviews ADD COLUMN IF NOT EXISTS strengths TEXT;
ALTER TABLE performance_reviews ADD COLUMN IF NOT EXISTS improvements TEXT;
ALTER TABLE performance_reviews ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'DRAFT'; -- 'DRAFT', 'SUBMITTED'

-- 4. Enable RLS for new table
ALTER TABLE performance_feedback ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Feedback viewable by employee and reviewer" ON performance_feedback;
CREATE POLICY "Feedback viewable by employee and reviewer" ON performance_feedback
    FOR SELECT
    USING (auth.uid() = employee_id OR auth.uid() = reviewer_id OR exists (
        select 1 from profiles where id = auth.uid() and role IN ('Admin', 'HR Admin')
    ));

DROP POLICY IF EXISTS "Feedback insertable by authenticated" ON performance_feedback;
CREATE POLICY "Feedback insertable by authenticated" ON performance_feedback
    FOR INSERT
    WITH CHECK (auth.uid() = reviewer_id);

-- 5. Documents integration (Using existing Documents table, just ensure we can tag them)
-- No schema change needed if we use 'category' column in 'documents' table.

-- 6. Add some sample data if none exists (for testing)
-- (Skipping sample data to avoid messing with real data, but purely ensuring schema is ready)
