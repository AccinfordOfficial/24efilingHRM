-- LEAVE MANAGEMENT UPDATE

-- 1. Create table for dynamic Leave Types
CREATE TABLE IF NOT EXISTS leave_types (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL UNIQUE, -- e.g. "Casual Leave"
    code TEXT NOT NULL UNIQUE, -- e.g. "CL", "SL"
    days_allowed INTEGER NOT NULL DEFAULT 0, -- Yearly quota
    description TEXT,
    color TEXT DEFAULT '#3B82F6', -- For calendar display
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2. Create Holidays table
CREATE TABLE IF NOT EXISTS holidays (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    date DATE NOT NULL,
    description TEXT,
    is_recurring BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 3. Update Leave Requests table
-- We are adding leave_type_id to link to the new table. 
-- We will keep the old 'type' column for now to avoid breaking existing queries immediately, but usage should switch to leave_type_id.
ALTER TABLE leave_requests 
ADD COLUMN IF NOT EXISTS leave_type_id UUID REFERENCES leave_types(id),
ADD COLUMN IF NOT EXISTS attachment_url TEXT,
ADD COLUMN IF NOT EXISTS rejection_reason TEXT,
ADD COLUMN IF NOT EXISTS approver_id UUID REFERENCES profiles(id);

-- 4. Seed default leave types if not exist
INSERT INTO leave_types (name, code, days_allowed, color)
VALUES 
    ('Casual Leave', 'CL', 12, '#10B981'),
    ('Sick Leave', 'SL', 10, '#EF4444'),
    ('Privilege Leave', 'PL', 15, '#F59E0B')
ON CONFLICT (name) DO NOTHING;

-- 5. RLS Policies for new tables

-- Leave Types: Everyone can read, Admins can manage
ALTER TABLE leave_types ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Everyone can read leave types" ON leave_types;
CREATE POLICY "Everyone can read leave types" ON leave_types FOR SELECT USING (true);

DROP POLICY IF EXISTS "Admins can manage leave types" ON leave_types;
CREATE POLICY "Admins can manage leave types" ON leave_types FOR ALL USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('Admin', 'HR Admin')));

-- Holidays: Everyone can read, Admins can manage
ALTER TABLE holidays ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Everyone can read holidays" ON holidays;
CREATE POLICY "Everyone can read holidays" ON holidays FOR SELECT USING (true);

DROP POLICY IF EXISTS "Admins can manage holidays" ON holidays;
CREATE POLICY "Admins can manage holidays" ON holidays FOR ALL USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('Admin', 'HR Admin')));

-- Update Leave Requests policies to ensure approvers can seeing/update
-- (Existing policies might already cover 'Admin'/'Manager' seeing all/subordinate requests, checking `database_schema.sql`...)

-- The existing policy "Users can view own leaves" covers Admin/Manager viewing ALL. 
-- CREATE POLICY "Users can view own leaves" ON leave_requests FOR SELECT USING (auth.uid() = employee_id OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('Admin', 'HR Admin', 'Manager')));
-- This is fine.

-- We need a policy allowed Managers to UPDATE requests (Approve/Reject)
DROP POLICY IF EXISTS "Managers can update leave requests" ON leave_requests;
CREATE POLICY "Managers can update leave requests" ON leave_requests FOR UPDATE USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('Admin', 'HR Admin', 'Manager'))
);

