-- Time Tracking Schema: Attendance Logs, Punches, and Timesheets

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Drop existing tables to ensure schema freshness (Avoids "column does not exist" if table exists with old schema)
DROP TABLE IF EXISTS attendance_punches CASCADE;
DROP TABLE IF EXISTS attendance_logs CASCADE;
DROP TABLE IF EXISTS timesheet_entries CASCADE;
DROP TABLE IF EXISTS attendance_settings CASCADE;

-- 1. Attendance Logs (Daily summary per employee)
CREATE TABLE attendance_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  employee_id UUID REFERENCES profiles(id) NOT NULL,
  date DATE NOT NULL,
  clock_in TIMESTAMP WITH TIME ZONE,
  clock_out TIMESTAMP WITH TIME ZONE,
  total_hours NUMERIC(6,2) DEFAULT 0,
  status TEXT DEFAULT 'PENDING' CHECK (status IN ('PRESENT', 'ABSENT', 'LATE', 'EARLY_EXIT', 'ON_LEAVE', 'PENDING')),
  source TEXT DEFAULT 'WEB', -- 'WEB', 'MOBILE', 'MANUAL'
  device_info JSONB,
  is_correction BOOLEAN DEFAULT FALSE,
  correction_reason TEXT,
  corrected_by UUID REFERENCES profiles(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()),
  UNIQUE(employee_id, date)
);

-- 2. Attendance Punches (Granular In/Out events)
CREATE TABLE attendance_punches (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  attendance_log_id UUID REFERENCES attendance_logs(id) ON DELETE CASCADE,
  employee_id UUID REFERENCES profiles(id) NOT NULL,
  punch_type TEXT NOT NULL CHECK (punch_type IN ('IN', 'OUT')),
  punch_time TIMESTAMP WITH TIME ZONE NOT NULL,
  source TEXT DEFAULT 'WEB',
  device_info JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 3. Timesheet Entries (Project/Task level tracking)
CREATE TABLE timesheet_entries (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  employee_id UUID REFERENCES profiles(id) NOT NULL,
  date DATE NOT NULL,
  project_id TEXT, -- Could reference a projects table if one exists
  task_id TEXT,    -- Could reference a tasks table
  start_time TIMESTAMP WITH TIME ZONE,
  end_time TIMESTAMP WITH TIME ZONE,
  hours NUMERIC(5,2) NOT NULL,
  billable BOOLEAN DEFAULT TRUE,
  description TEXT,
  status TEXT DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'SUBMITTED', 'APPROVED', 'REJECTED')),
  approver_id UUID REFERENCES profiles(id),
  rejection_reason TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- 4. Attendance Settings (Global Configuration)
CREATE TABLE attendance_settings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  setting_key TEXT UNIQUE NOT NULL,
  setting_value JSONB,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- Insert default settings
INSERT INTO attendance_settings (setting_key, setting_value) VALUES
('work_hours', '{"start": "09:00", "end": "18:00", "grace_period_minutes": 15}'::jsonb)
ON CONFLICT (setting_key) DO NOTHING;


-- RLS Policies

-- Attendance Logs
ALTER TABLE attendance_logs ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Auth read attendance" ON attendance_logs;
CREATE POLICY "Auth read attendance" ON attendance_logs
    FOR SELECT TO authenticated
    USING (auth.uid() = employee_id OR exists (select 1 from profiles where id = auth.uid() and role IN ('Admin', 'HR Admin', 'Manager'))); -- Placeholder for admin check

DROP POLICY IF EXISTS "Auth insert attendance" ON attendance_logs;
CREATE POLICY "Auth insert attendance" ON attendance_logs
    FOR INSERT TO authenticated
    WITH CHECK (auth.uid() = employee_id);
    
DROP POLICY IF EXISTS "Auth update attendance" ON attendance_logs;
CREATE POLICY "Auth update attendance" ON attendance_logs
    FOR UPDATE TO authenticated
    USING (auth.uid() = employee_id OR exists (select 1 from profiles where id = auth.uid() and role IN ('Admin', 'HR Admin', 'Manager')));

-- Attendance Punches
ALTER TABLE attendance_punches ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Auth read punches" ON attendance_punches;
CREATE POLICY "Auth read punches" ON attendance_punches
    FOR SELECT TO authenticated
    USING (auth.uid() = employee_id OR exists (select 1 from profiles where id = auth.uid() and role IN ('Admin', 'HR Admin', 'Manager')));

DROP POLICY IF EXISTS "Auth insert punches" ON attendance_punches;
CREATE POLICY "Auth insert punches" ON attendance_punches
    FOR INSERT TO authenticated
    WITH CHECK (auth.uid() = employee_id);

-- Timesheet Entries
ALTER TABLE timesheet_entries ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Auth read timesheets" ON timesheet_entries;
CREATE POLICY "Auth read timesheets" ON timesheet_entries
    FOR SELECT TO authenticated
    USING (auth.uid() = employee_id OR exists (select 1 from profiles where id = auth.uid() and role IN ('Admin', 'HR Admin', 'Manager')));

DROP POLICY IF EXISTS "Auth all timesheets" ON timesheet_entries;
CREATE POLICY "Auth all timesheets" ON timesheet_entries
    FOR ALL TO authenticated
    USING (auth.uid() = employee_id OR exists (select 1 from profiles where id = auth.uid() and role IN ('Admin', 'HR Admin', 'Manager')));


-- Indexes
CREATE INDEX IF NOT EXISTS idx_attendance_logs_emp_date ON attendance_logs(employee_id, date);
CREATE INDEX IF NOT EXISTS idx_punches_log_id ON attendance_punches(attendance_log_id);
CREATE INDEX IF NOT EXISTS idx_timesheet_emp_date ON timesheet_entries(employee_id, date);

SELECT 'Time Tracking schema created successfully' as result;
