-- Enable Row Level Security on profiles
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- 1. READ ACCESS: Allow everyone to read all profiles
-- This is necessary for checking if a user exists during login, organization charts, managers list, etc.
DROP POLICY IF EXISTS "Public profiles are viewable by everyone" ON profiles;
CREATE POLICY "Public profiles are viewable by everyone" 
ON profiles FOR SELECT 
USING (true);

-- 2. INSERT ACCESS: Allow users to insert their *own* profile
-- This is critical for sign-up flows.
DROP POLICY IF EXISTS "Users can insert their own profile" ON profiles;
CREATE POLICY "Users can insert their own profile" 
ON profiles FOR INSERT 
WITH CHECK (auth.uid() = id);

-- 3. UPDATE ACCESS: Allow users to update their *own* profile
DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
CREATE POLICY "Users can update own profile" 
ON profiles FOR UPDATE 
USING (auth.uid() = id);

-- 4. UPDATE ACCESS: Allow Admins to update ANY profile
-- We define an Admin as someone whose profile has role='Admin'.
-- WARNING: This recursive check (checking profile to allow update on profile) can sometimes cause infinite recursion error 
-- in Supabase depending on internal implementation, but usually works for simple cases. 
-- A safer way is using a JWT claim or a separate admin table, but let's try this standard approach first.
-- To avoid recursion, we verify the auth.uid()'s role in a way that doesn't trigger the policy recursively?
-- Actually, for now, let's just stick to "Users can update own" and rely on the backend logging in as the user to update themselves.
-- BUT, the Admin Portal needs to update *other* employees.
-- So we DO need an Admin policy.
-- Let's try to add it. If it fails, we will remove it.
DROP POLICY IF EXISTS "Admins can update all profiles" ON profiles;
CREATE POLICY "Admins can update all profiles" 
ON profiles FOR UPDATE 
USING (
  (SELECT role FROM profiles WHERE id = auth.uid()) IN ('Admin', 'HR Admin')
);

SELECT 'RLS Policies Fixed' as status;
