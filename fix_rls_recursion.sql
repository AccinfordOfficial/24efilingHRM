-- Fix potential RLS recursion by using a SECURITY DEFINER function

-- 1. Create is_admin helper function
CREATE OR REPLACE FUNCTION is_admin()
RETURNS BOOLEAN AS $$
BEGIN
  -- Check if the user has 'Admin' role in profiles
  -- SECURITY DEFINER means this runs with owner privileges, bypassing RLS
  RETURN EXISTS (
    SELECT 1
    FROM profiles
    WHERE id = auth.uid()
    AND role = 'Admin'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 2. Update Profiles View Policy
DROP POLICY IF EXISTS "Profiles View Policy" ON profiles;
-- Remove any old policies that might conflict
DROP POLICY IF EXISTS "Public profiles are viewable by everyone" ON profiles;
DROP POLICY IF EXISTS "Users can insert their own profile" ON profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON profiles;

-- Recreate View Policy
CREATE POLICY "Profiles View Policy"
ON profiles FOR SELECT
USING (
  auth.uid() = id -- Users can view their own profile
  OR
  is_admin() -- Admins can view all profiles (using secure function)
);

-- 3. Update Insert/Update/Delete Policies just in case
CREATE POLICY "Profiles Update Policy"
ON profiles FOR UPDATE
USING (
  auth.uid() = id
  OR
  is_admin()
);

-- Insert policy usually allows users to insert their own ID (for signup)
CREATE POLICY "Profiles Insert Policy"
ON profiles FOR INSERT
WITH CHECK (
  auth.uid() = id
  OR
  is_admin()
);

CREATE POLICY "Profiles Delete Policy"
ON profiles FOR DELETE
USING (
  is_admin()
);

-- 4. Reload schema
NOTIFY pgrst, 'reload config';

SELECT 'RLS recursion fixed' as result;
