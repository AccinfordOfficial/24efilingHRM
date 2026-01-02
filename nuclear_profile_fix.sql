-- Force RLS to be correct for Profiles
-- This script does EVERYTHING needed to ensure reading/writing profiles works.

BEGIN;

-- 1. Ensure table exists and has RLS enabled
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT,
    role TEXT,
    first_name TEXT,
    last_name TEXT,
    status TEXT DEFAULT 'ACTIVE',
    job_title TEXT,
    department TEXT,
    date_of_joining TIMESTAMP WITH TIME ZONE,
    employee_code TEXT,
    phone TEXT,
    avatar_url TEXT,
    manager_id UUID,
    office TEXT,
    employment_type TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- Ensure columns exist if table was already created
DO $$
BEGIN
    ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS job_title TEXT;
    ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS department TEXT;
    ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS date_of_joining TIMESTAMP WITH TIME ZONE;
    ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS employee_code TEXT;
    ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS phone TEXT;
    ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS avatar_url TEXT;
    ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS manager_id UUID REFERENCES public.profiles(id);
    ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS office TEXT;
    ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS employment_type TEXT;
EXCEPTION
    WHEN duplicate_column THEN RAISE NOTICE 'column already exists';
END $$;

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- 2. Grant permissions to authenticated users
GRANT ALL ON TABLE public.profiles TO authenticated;
GRANT ALL ON TABLE public.profiles TO service_role;

-- 3. DROP ALL existing policies to avoid conflicts
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;
DROP POLICY IF EXISTS "Admins can view all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Admins can update all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Enable read access for own profile" ON public.profiles;
DROP POLICY IF EXISTS "Enable insert for own profile" ON public.profiles;
DROP POLICY IF EXISTS "Enable update for own profile" ON public.profiles;
DROP POLICY IF EXISTS "Allow_Read_Own" ON public.profiles;
DROP POLICY IF EXISTS "Allow_Update_Own" ON public.profiles;
DROP POLICY IF EXISTS "Allow_Insert_Own" ON public.profiles;
DROP POLICY IF EXISTS "Allow_Admin_Read_All" ON public.profiles;
DROP POLICY IF EXISTS "Allow_Admin_Write_All" ON public.profiles;
-- Cleanup from other fix scripts
DROP POLICY IF EXISTS "Profiles View Policy" ON public.profiles;
DROP POLICY IF EXISTS "Profiles Update Policy" ON public.profiles;
DROP POLICY IF EXISTS "Profiles Insert Policy" ON public.profiles;
DROP POLICY IF EXISTS "Profiles Delete Policy" ON public.profiles;
DROP POLICY IF EXISTS "Public profiles are viewable by everyone" ON public.profiles;
DROP POLICY IF EXISTS "Users can insert their own profile" ON public.profiles;

-- Create helper function to avoid RLS recursion
CREATE OR REPLACE FUNCTION public.check_is_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role IN ('Admin', 'HR Admin')
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 4. Re-create SIMPLE, ROBUST policies

-- Allow users to view their own profile
CREATE POLICY "Allow_Read_Own"
ON public.profiles
FOR SELECT
USING (auth.uid() = id);

-- Allow users to update their own profile
CREATE POLICY "Allow_Update_Own"
ON public.profiles
FOR UPDATE
USING (auth.uid() = id);

-- Allow users to insert their own profile (Crucial for first login)
CREATE POLICY "Allow_Insert_Own"
ON public.profiles
FOR INSERT
WITH CHECK (auth.uid() = id);

-- Allow Admins to do EVERYTHING (using a subquery to avoid recursion issues if possible, but keeping it simple first)
-- We use a simpler approach: If you have role 'Admin' or 'HR Admin' in your metadata, or if you are in the profiles table.
-- To avoid recursion, we'll split the admin policy or rely on the fact that admins can read themselves via the first policy.

CREATE POLICY "Allow_Admin_Read_All"
ON public.profiles
FOR SELECT
USING ( public.check_is_admin() );

CREATE POLICY "Allow_Admin_Write_All"
ON public.profiles
FOR UPDATE
USING ( public.check_is_admin() );

COMMIT;

NOTIFY pgrst, 'reload config';
