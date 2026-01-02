-- Fix RLS Login issues v2 - Improved Search Path
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Drop everything to be clean
DROP POLICY IF EXISTS "Profiles View Policy" ON profiles;
DROP POLICY IF EXISTS "Profiles Insert Policy" ON profiles;
DROP POLICY IF EXISTS "Profiles Update Policy" ON profiles;
DROP POLICY IF EXISTS "Profiles Delete Policy" ON profiles;

-- Redefine is_admin with broader search_path to ensure auth.uid() works
CREATE OR REPLACE FUNCTION is_admin()
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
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

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- Simple policies
CREATE POLICY "Profiles View Policy" ON profiles FOR SELECT USING (auth.uid() = id OR is_admin());
CREATE POLICY "Profiles Insert Policy" ON profiles FOR INSERT WITH CHECK (auth.uid() = id OR is_admin());
CREATE POLICY "Profiles Update Policy" ON profiles FOR UPDATE USING (auth.uid() = id OR is_admin());
CREATE POLICY "Profiles Delete Policy" ON profiles FOR DELETE USING (is_admin());

-- Permissions
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT ALL ON profiles TO authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO authenticated;

SELECT 'Login RLS v2 applied' as result;
