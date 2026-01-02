-- Fix Login and RLS Issues - Final Robust Version

-- 1. Ensure Extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. Drop existing policies to clear conflicts
DROP POLICY IF EXISTS "Profiles View Policy" ON profiles;
DROP POLICY IF EXISTS "Public profiles are viewable by everyone" ON profiles;
DROP POLICY IF EXISTS "Users can insert their own profile" ON profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
DROP POLICY IF EXISTS "Profiles Update Policy" ON profiles;
DROP POLICY IF EXISTS "Profiles Insert Policy" ON profiles;
DROP POLICY IF EXISTS "Profiles Delete Policy" ON profiles;

-- 3. Replace is_admin function with robust version
-- SECURITY DEFINER ensures it runs with owner privileges, bypassing RLS
CREATE OR REPLACE FUNCTION is_admin()
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1
    FROM profiles
    WHERE id = auth.uid()
    AND role = 'Admin'
  );
END;
$$;

-- 4. Enable RLS
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- 5. Create Policies

-- VIEW: All users see themselves. Admins see everyone.
-- This allows verifyUser to succeed for the logging-in user.
CREATE POLICY "Profiles View Policy"
ON profiles FOR SELECT
USING (
  auth.uid() = id
  OR
  is_admin()
);

-- INSERT: Users can insert their own profile (during signup/first login)
CREATE POLICY "Profiles Insert Policy"
ON profiles FOR INSERT
WITH CHECK (
  auth.uid() = id
  OR
  is_admin()
);

-- UPDATE: Users can update themselves, Admins can update anyone
CREATE POLICY "Profiles Update Policy"
ON profiles FOR UPDATE
USING (
  auth.uid() = id
  OR
  is_admin()
);

-- DELETE: Only Admins can delete
CREATE POLICY "Profiles Delete Policy"
ON profiles FOR DELETE
USING (
  is_admin()
);

-- 6. Grant usage to authenticated users to ensure they can actually access the tables
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT ALL ON profiles TO authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO authenticated;

SELECT 'Login RLS fixed' as result;
