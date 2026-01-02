
-- Fix RLS policies to include 'Administrator' and 'Super Admin' roles
-- We cast role to text to avoid enum mismatch errors

-- 1. Attendance Logs
DROP POLICY IF EXISTS "Auth read attendance" ON attendance_logs;
CREATE POLICY "Auth read attendance" ON attendance_logs
    FOR SELECT TO authenticated
    USING (
        auth.uid() = employee_id OR 
        exists (
            select 1 from profiles 
            where id = auth.uid() 
            and role::text IN ('Admin', 'HR Admin', 'Manager', 'Administrator', 'Super Admin')
        )
    );

DROP POLICY IF EXISTS "Auth update attendance" ON attendance_logs;
CREATE POLICY "Auth update attendance" ON attendance_logs
    FOR UPDATE TO authenticated
    USING (
        auth.uid() = employee_id OR 
        exists (
            select 1 from profiles 
            where id = auth.uid() 
            and role::text IN ('Admin', 'HR Admin', 'Manager', 'Administrator', 'Super Admin')
        )
    );

-- 2. Attendance Punches
DROP POLICY IF EXISTS "Auth read punches" ON attendance_punches;
CREATE POLICY "Auth read punches" ON attendance_punches
    FOR SELECT TO authenticated
    USING (
        auth.uid() = employee_id OR 
        exists (
            select 1 from profiles 
            where id = auth.uid() 
            and role::text IN ('Admin', 'HR Admin', 'Manager', 'Administrator', 'Super Admin')
        )
    );

-- 3. Timesheet Entries
DROP POLICY IF EXISTS "Auth read timesheets" ON timesheet_entries;
CREATE POLICY "Auth read timesheets" ON timesheet_entries
    FOR SELECT TO authenticated
    USING (
        auth.uid() = employee_id OR 
        exists (
            select 1 from profiles 
            where id = auth.uid() 
            and role::text IN ('Admin', 'HR Admin', 'Manager', 'Administrator', 'Super Admin')
        )
    );

DROP POLICY IF EXISTS "Auth all timesheets" ON timesheet_entries;
CREATE POLICY "Auth all timesheets" ON timesheet_entries
    FOR ALL TO authenticated
    USING (
        auth.uid() = employee_id OR 
        exists (
            select 1 from profiles 
            where id = auth.uid() 
            and role::text IN ('Admin', 'HR Admin', 'Manager', 'Administrator', 'Super Admin')
        )
    );

SELECT 'RLS Policies Updated via Text Cast' as result;
