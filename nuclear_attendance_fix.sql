-- Comprehensive Fix for Attendance System
-- 1. Ensure Tables Exist
-- 2. Ensure Columns Exist (esp. 'status')
-- 3. Fix RLS Policies (Critical for "Action Failed" error)
-- 4. Fix Constraints

-- 1. Attendance Logs
CREATE TABLE IF NOT EXISTS attendance_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    employee_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    clock_in TIMESTAMPTZ,
    clock_out TIMESTAMPTZ,
    total_hours NUMERIC(5,2) DEFAULT 0,
    status TEXT DEFAULT 'PENDING', -- PENDING, WORKING, ON_BREAK, COMPLETED
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()),
    UNIQUE(employee_id, date)
);

-- Ensure status column exists
DO $$ 
BEGIN 
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'attendance_logs' AND column_name = 'status') THEN 
        ALTER TABLE attendance_logs ADD COLUMN status TEXT DEFAULT 'PENDING'; 
    END IF; 
END $$;

-- 2. Attendance Punches
CREATE TABLE IF NOT EXISTS attendance_punches (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    attendance_log_id UUID REFERENCES attendance_logs(id) ON DELETE CASCADE,
    employee_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    punch_type TEXT NOT NULL CHECK (punch_type IN ('IN', 'OUT', 'BREAK_START', 'BREAK_END')),
    punch_time TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
    notes TEXT,
    source TEXT DEFAULT 'WEB', -- WEB, MOBILE, TERMINAL
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 3. RLS Policies
ALTER TABLE attendance_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE attendance_punches ENABLE ROW LEVEL SECURITY;

-- Drop existing policies to ensure clean state
DROP POLICY IF EXISTS "Users can view their own attendance logs" ON attendance_logs;
DROP POLICY IF EXISTS "Users can insert their own attendance logs" ON attendance_logs;
DROP POLICY IF EXISTS "Users can update their own attendance logs" ON attendance_logs;
DROP POLICY IF EXISTS "Admins can view all attendance logs" ON attendance_logs;
DROP POLICY IF EXISTS "Admins can manage all attendance logs" ON attendance_logs;

DROP POLICY IF EXISTS "Users can view their own punches" ON attendance_punches;
DROP POLICY IF EXISTS "Users can insert their own punches" ON attendance_punches;
DROP POLICY IF EXISTS "Admins can view all punches" ON attendance_punches;

-- Define Policies for Logs
CREATE POLICY "Users can view their own attendance logs" ON attendance_logs
    FOR SELECT USING (auth.uid() = employee_id);

CREATE POLICY "Users can insert their own attendance logs" ON attendance_logs
    FOR INSERT WITH CHECK (auth.uid() = employee_id);

CREATE POLICY "Users can update their own attendance logs" ON attendance_logs
    FOR UPDATE USING (auth.uid() = employee_id);

CREATE POLICY "Admins can view all attendance logs" ON attendance_logs
    FOR ALL USING (
        EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('Admin', 'HR Admin', 'Manager'))
    );

-- Define Policies for Punches
CREATE POLICY "Users can view their own punches" ON attendance_punches
    FOR SELECT USING (auth.uid() = employee_id);

CREATE POLICY "Users can insert their own punches" ON attendance_punches
    FOR INSERT WITH CHECK (auth.uid() = employee_id);

CREATE POLICY "Admins can view all punches" ON attendance_punches
    FOR ALL USING (
        EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('Admin', 'HR Admin', 'Manager'))
    );

-- 4. Constraint Updates (Safe)
ALTER TABLE attendance_punches DROP CONSTRAINT IF EXISTS attendance_punches_punch_type_check;
ALTER TABLE attendance_punches ADD CONSTRAINT attendance_punches_punch_type_check CHECK (punch_type IN ('IN', 'OUT', 'BREAK_START', 'BREAK_END'));

-- Fix attendance_logs status constraint
ALTER TABLE attendance_logs DROP CONSTRAINT IF EXISTS attendance_logs_status_check;
ALTER TABLE attendance_logs ADD CONSTRAINT attendance_logs_status_check 
    CHECK (status IN ('PENDING', 'WORKING', 'ON_BREAK', 'COMPLETED', 'PRESENT', 'ABSENT', 'LATE', 'EARLY_EXIT', 'ON_LEAVE'));

-- 5. Grant Permissions (Fixes potential 403 errors)
GRANT ALL ON attendance_logs TO authenticated;
GRANT ALL ON attendance_punches TO authenticated;
