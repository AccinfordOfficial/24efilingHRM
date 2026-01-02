
-- MEGA FIX: Apply ALL missing constraints and policies for Attendance & Breaks
-- This script fixes "Failed to start break" by updating constraints and RLS policies.

-- 1. FIX CONSTRAINT: Allow Break Statuses
ALTER TABLE attendance_logs DROP CONSTRAINT IF EXISTS attendance_logs_status_check;
ALTER TABLE attendance_logs 
ADD CONSTRAINT attendance_logs_status_check 
CHECK (status IN (
    'PENDING', 'PRESENT', 'ABSENT', 'LATE', 'EARLY_EXIT', 'ON_LEAVE', 
    'WORKING', 'ON_BREAK', 'COMPLETED'
));

-- 2. FIX PUNCH TYPES: Allow Break Punch Types
ALTER TABLE attendance_punches DROP CONSTRAINT IF EXISTS attendance_punches_punch_type_check;
ALTER TABLE attendance_punches
ADD CONSTRAINT attendance_punches_punch_type_check
CHECK (punch_type IN ('IN', 'OUT', 'BREAK_START', 'BREAK_END'));

-- 3. FIX RLS: Ensure full access for Admin variants and Employee Inserts
-- Attendance Logs
DROP POLICY IF EXISTS "Auth read attendance" ON attendance_logs;
CREATE POLICY "Auth read attendance" ON attendance_logs FOR SELECT TO authenticated
USING (
    auth.uid() = employee_id OR 
    exists (select 1 from profiles where id = auth.uid() and role::text IN ('Admin', 'HR Admin', 'Manager', 'Administrator', 'Super Admin'))
);

DROP POLICY IF EXISTS "Auth insert attendance" ON attendance_logs;
CREATE POLICY "Auth insert attendance" ON attendance_logs FOR INSERT TO authenticated
WITH CHECK (auth.uid() = employee_id);

DROP POLICY IF EXISTS "Auth update attendance" ON attendance_logs;
CREATE POLICY "Auth update attendance" ON attendance_logs FOR UPDATE TO authenticated
USING (
    auth.uid() = employee_id OR 
    exists (select 1 from profiles where id = auth.uid() and role::text IN ('Admin', 'HR Admin', 'Manager', 'Administrator', 'Super Admin'))
);

-- Attendance Punches
DROP POLICY IF EXISTS "Auth read punches" ON attendance_punches;
CREATE POLICY "Auth read punches" ON attendance_punches FOR SELECT TO authenticated
USING (
    auth.uid() = employee_id OR 
    exists (select 1 from profiles where id = auth.uid() and role::text IN ('Admin', 'HR Admin', 'Manager', 'Administrator', 'Super Admin'))
);

DROP POLICY IF EXISTS "Auth insert punches" ON attendance_punches;
CREATE POLICY "Auth insert punches" ON attendance_punches FOR INSERT TO authenticated
WITH CHECK (auth.uid() = employee_id);

-- Timesheet Entries
DROP POLICY IF EXISTS "Auth read timesheets" ON timesheet_entries;
CREATE POLICY "Auth read timesheets" ON timesheet_entries FOR SELECT TO authenticated
USING (
    auth.uid() = employee_id OR 
    exists (select 1 from profiles where id = auth.uid() and role::text IN ('Admin', 'HR Admin', 'Manager', 'Administrator', 'Super Admin'))
);

DROP POLICY IF EXISTS "Auth all timesheets" ON timesheet_entries;
CREATE POLICY "Auth all timesheets" ON timesheet_entries FOR ALL TO authenticated
USING (
    auth.uid() = employee_id OR 
    exists (select 1 from profiles where id = auth.uid() and role::text IN ('Admin', 'HR Admin', 'Manager', 'Administrator', 'Super Admin'))
);

SELECT 'Mega Fix Applied: Constraints and Policies Updated' as result;
