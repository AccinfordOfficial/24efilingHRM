-- Fix Attendance Schema - Robust Version (Run this in Supabase SQL Editor)

-- 1. Create tables if they don't exist
CREATE TABLE IF NOT EXISTS attendance_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    employee_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    date DATE NOT NULL DEFAULT CURRENT_DATE,
    clock_in TIMESTAMP WITH TIME ZONE,
    clock_out TIMESTAMP WITH TIME ZONE,
    status VARCHAR DEFAULT 'PENDING', 
    total_hours DECIMAL(5,2) DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(employee_id, date)
);

CREATE TABLE IF NOT EXISTS attendance_punches (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    attendance_log_id UUID REFERENCES attendance_logs(id) ON DELETE CASCADE,
    employee_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    punch_type VARCHAR, -- Constraint added below
    punch_time TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    source VARCHAR DEFAULT 'WEB',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. Add 'status' column to attendance_logs if it doesn't exist (SAFE ALTER)
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'attendance_logs' AND column_name = 'status') THEN
        ALTER TABLE attendance_logs ADD COLUMN status VARCHAR DEFAULT 'PENDING';
    END IF;
END $$;

-- 3. Update Check Constraint on attendance_punches
ALTER TABLE attendance_punches DROP CONSTRAINT IF EXISTS attendance_punches_punch_type_check;
ALTER TABLE attendance_punches ADD CONSTRAINT attendance_punches_punch_type_check 
    CHECK (punch_type IN ('IN', 'OUT', 'BREAK_START', 'BREAK_END'));

-- 4. Enable RLS
ALTER TABLE attendance_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE attendance_punches ENABLE ROW LEVEL SECURITY;

-- 5. Policies
DROP POLICY IF EXISTS "Users can view own attendance logs" ON attendance_logs;
CREATE POLICY "Users can view own attendance logs" ON attendance_logs FOR SELECT USING (auth.uid() = employee_id);

DROP POLICY IF EXISTS "Admins can view all attendance logs" ON attendance_logs;
CREATE POLICY "Admins can view all attendance logs" ON attendance_logs FOR SELECT USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('Admin', 'HR Admin', 'Manager')));

DROP POLICY IF EXISTS "Users can insert own attendance log" ON attendance_logs;
CREATE POLICY "Users can insert own attendance log" ON attendance_logs FOR INSERT WITH CHECK (auth.uid() = employee_id);

DROP POLICY IF EXISTS "Users can update own attendance log" ON attendance_logs;
CREATE POLICY "Users can update own attendance log" ON attendance_logs FOR UPDATE USING (auth.uid() = employee_id);

DROP POLICY IF EXISTS "Users can view own punches" ON attendance_punches;
CREATE POLICY "Users can view own punches" ON attendance_punches FOR SELECT USING (auth.uid() = employee_id);

DROP POLICY IF EXISTS "Users can insert own punches" ON attendance_punches;
CREATE POLICY "Users can insert own punches" ON attendance_punches FOR INSERT WITH CHECK (auth.uid() = employee_id);

DROP POLICY IF EXISTS "Admins can view all punches" ON attendance_punches;
CREATE POLICY "Admins can view all punches" ON attendance_punches FOR SELECT USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('Admin', 'HR Admin', 'Manager')));
