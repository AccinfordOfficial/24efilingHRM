-- Fix Leave Request Approval: Schema, RLS, and Data

-- 1. Ensure Columns Exist (in case previous migrations failed)
ALTER TABLE leave_requests ADD COLUMN IF NOT EXISTS leave_type_id UUID REFERENCES leave_types(id);
ALTER TABLE leave_requests ADD COLUMN IF NOT EXISTS rejection_reason TEXT;
ALTER TABLE leave_requests ADD COLUMN IF NOT EXISTS approver_id UUID REFERENCES profiles(id);
ALTER TABLE leave_requests ADD COLUMN IF NOT EXISTS attachment_url TEXT;

-- 2. Ensure RLS is enabled and correct Update Policy exists
ALTER TABLE leave_requests ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Managers can update leave requests" ON leave_requests;
DROP POLICY IF EXISTS "Admins can update leave requests" ON leave_requests;

-- Allow Admins, HR Admins, and Managers to UPDATE status (Approve/Reject)
CREATE POLICY "Managers can update leave requests" ON leave_requests
FOR UPDATE
USING (
  EXISTS (
    SELECT 1 FROM profiles 
    WHERE id = auth.uid() 
    AND role IN ('Admin', 'HR Admin', 'Manager')
  )
);

-- 3. Ensure Leave Types are readable
ALTER TABLE leave_types ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Everyone can read leave types" ON leave_types;
CREATE POLICY "Everyone can read leave types" ON leave_types FOR SELECT USING (true);


-- 4. Fix "Unknown Type" data (Backfill mapping)
DO $$
BEGIN
    UPDATE leave_requests lr
    SET leave_type_id = (SELECT id FROM leave_types WHERE name = 'Casual Leave' LIMIT 1)
    WHERE lr.leave_type_id IS NULL AND lower(lr.type::text) = 'casual';

    UPDATE leave_requests lr
    SET leave_type_id = (SELECT id FROM leave_types WHERE name = 'Sick Leave' LIMIT 1)
    WHERE lr.leave_type_id IS NULL AND lower(lr.type::text) = 'sick';

    UPDATE leave_requests lr
    SET leave_type_id = (SELECT id FROM leave_types WHERE name = 'Privilege Leave' LIMIT 1)
    WHERE lr.leave_type_id IS NULL AND lower(lr.type::text) = 'vacation';
END $$;
