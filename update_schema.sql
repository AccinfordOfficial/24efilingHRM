-- Add missing columns to profiles table to support Employee Management design

ALTER TABLE profiles ADD COLUMN IF NOT EXISTS office TEXT;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS employee_code TEXT;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS phone TEXT;

-- Verify employment_type check constraint includes 'Part time' etc if needed. 
-- The existing schema had: CHECK (employment_type IN ('FULL_TIME', 'PART_TIME', 'CONTRACT', 'INTERN'))
-- The UI shows "Full time", "Part time", "Contractor". 
-- I will map the UI display "Full time" to DB "FULL_TIME" etc. in the frontend.

-- Display confirmation
SELECT 'Schema updated successfully' as status;
Login request timed out. Please check your network or try again.