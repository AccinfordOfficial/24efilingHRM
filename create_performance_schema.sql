-- Create Performance Management Schema

-- Enable UUID extension if not already enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Performance Cycles
CREATE TABLE IF NOT EXISTS performance_cycles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    description TEXT,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('PLANNED', 'ACTIVE', 'CLOSED', 'ARCHIVED')) DEFAULT 'PLANNED',
    goal_type TEXT DEFAULT 'OKR', -- 'OKR' or 'KPI'
    score_scale TEXT DEFAULT '1-5',
    visibility TEXT DEFAULT 'ALL', -- 'ALL', 'DEPT', 'SELECTED'
    created_by UUID REFERENCES profiles(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- 2. Performance Goals
CREATE TABLE IF NOT EXISTS performance_goals (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    cycle_id UUID REFERENCES performance_cycles(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    description TEXT,
    owner_id UUID REFERENCES profiles(id) NOT NULL, -- Employee
    manager_id UUID REFERENCES profiles(id), -- Reporting Manager
    weight NUMERIC(5,2) DEFAULT 0, -- Weight percentage
    target_value TEXT, -- e.g., '50%', '$10k'
    start_date DATE,
    end_date DATE,
    status TEXT CHECK (status IN ('NOT_STARTED', 'IN_PROGRESS', 'UNDER_REVIEW', 'COMPLETED')) DEFAULT 'NOT_STARTED',
    visibility TEXT DEFAULT 'TEAM', -- 'TEAM', 'PRIVATE', 'HR'
    goal_type TEXT DEFAULT 'Objective', -- 'Objective', 'KR', 'KPI'
    created_by UUID REFERENCES profiles(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- 3. Performance Reviews (Self & Manager Assessments)
CREATE TABLE IF NOT EXISTS performance_reviews (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    goal_id UUID REFERENCES performance_goals(id) ON DELETE CASCADE,
    reviewer_id UUID REFERENCES profiles(id) NOT NULL,
    review_type TEXT NOT NULL CHECK (review_type IN ('SELF', 'MANAGER', 'HR_CALIBRATION')),
    rating NUMERIC(5,2), -- Score based on scale
    comments TEXT,
    evidence_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 4. Performance Final Scores (Cycle Summary)
CREATE TABLE IF NOT EXISTS performance_final_scores (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    cycle_id UUID REFERENCES performance_cycles(id) ON DELETE CASCADE,
    employee_id UUID REFERENCES profiles(id) NOT NULL,
    total_score NUMERIC(6,2),
    rating_label TEXT, -- e.g. 'Exceeds Expectations'
    final_comments TEXT,
    finalized_by UUID REFERENCES profiles(id),
    finalized_at TIMESTAMP WITH TIME ZONE,
    CONSTRAINT unique_cycle_employee UNIQUE (cycle_id, employee_id)
);

-- RLS Policies

-- Cycles: Admin full access, others read-only (if active)
ALTER TABLE performance_cycles ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admin full access cycles" ON performance_cycles;
CREATE POLICY "Admin full access cycles" ON performance_cycles
    FOR ALL TO authenticated
    USING (true) WITH CHECK (true); -- For now permissive, restrict in app logic or refine later

-- Goals: 
-- Admin: Full access
-- Manager: Full access to team goals
-- Employee: Read own, Edit own (limited fields, usually progress)
ALTER TABLE performance_goals ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Authenticated full access goals" ON performance_goals;
CREATE POLICY "Authenticated full access goals" ON performance_goals
    FOR ALL TO authenticated
    USING (true) WITH CHECK (true);

-- Reviews:
-- Admin: Full access
-- Manager: Create/Read for team
-- Employee: Create/Read self
ALTER TABLE performance_reviews ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Authenticated full access reviews" ON performance_reviews;
CREATE POLICY "Authenticated full access reviews" ON performance_reviews
    FOR ALL TO authenticated
    USING (true) WITH CHECK (true);

-- Final Scores:
-- Admin/Manager: Full access
-- Employee: Read own (if finalized)
ALTER TABLE performance_final_scores ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Authenticated full access scores" ON performance_final_scores;
CREATE POLICY "Authenticated full access scores" ON performance_final_scores
    FOR ALL TO authenticated
    USING (true) WITH CHECK (true);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_goals_cycle ON performance_goals(cycle_id);
CREATE INDEX IF NOT EXISTS idx_goals_owner ON performance_goals(owner_id);
CREATE INDEX IF NOT EXISTS idx_goals_manager ON performance_goals(manager_id);
CREATE INDEX IF NOT EXISTS idx_reviews_goal ON performance_reviews(goal_id);
CREATE INDEX IF NOT EXISTS idx_scores_cycle_emp ON performance_final_scores(cycle_id, employee_id);

SELECT 'Performance module schema created successfully' as result;
