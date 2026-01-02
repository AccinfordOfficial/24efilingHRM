
-- Final Setup for Documents Module
-- Run this script in the Supabase SQL Editor to fix table schema, RLS, and Storage bucket permissions.

BEGIN;

--------------------------------------------------------------------------------
-- 1. Database Schema
--------------------------------------------------------------------------------

-- Ensure the 'documents' table exists with the correct columns
CREATE TABLE IF NOT EXISTS public.documents (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Add columns if they don't exist (idempotent)
DO $$
BEGIN
    ALTER TABLE public.documents ADD COLUMN IF NOT EXISTS title TEXT;
    ALTER TABLE public.documents ADD COLUMN IF NOT EXISTS category TEXT DEFAULT 'Other';
    ALTER TABLE public.documents ADD COLUMN IF NOT EXISTS file_url TEXT;
    ALTER TABLE public.documents ADD COLUMN IF NOT EXISTS uploaded_by UUID REFERENCES auth.users(id);
    ALTER TABLE public.documents ADD COLUMN IF NOT EXISTS owner_id UUID REFERENCES public.profiles(id);
    ALTER TABLE public.documents ADD COLUMN IF NOT EXISTS access_level TEXT DEFAULT 'Public';
    
    -- Ensure owner_id is nullable (it seems to be by default, but just checking logic)
    -- If we want to assign documents to specific employees later, we can update this.
EXCEPTION
    WHEN duplicate_column THEN RAISE NOTICE 'column already exists';
END $$;

-- Enable RLS
ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;

-- Clean up existing policies to avoid conflicts
DROP POLICY IF EXISTS "Allow_Read_Docs" ON public.documents;
DROP POLICY IF EXISTS "Allow_Insert_Docs" ON public.documents;
DROP POLICY IF EXISTS "Allow_Delete_Docs" ON public.documents;
DROP POLICY IF EXISTS "Documents viewable by everyone" ON public.documents;
DROP POLICY IF EXISTS "Documents viewable by owner and admin" ON public.documents;
DROP POLICY IF EXISTS "Documents insertable by authenticated" ON public.documents;

-- Create Policies

-- READ: 1. Owner can see. 2. Uploader can see. 3. Admins can see. 4. Public access_level can be seen by all authenticated.
CREATE POLICY "Allow_Read_Docs"
ON public.documents
FOR SELECT
USING (
    auth.role() = 'authenticated' AND (
        access_level = 'Public' OR
        owner_id = auth.uid() OR 
        uploaded_by = auth.uid() OR 
        EXISTS (
            SELECT 1 FROM public.profiles 
            WHERE id = auth.uid() AND role IN ('Admin', 'HR Admin')
        )
    )
);

-- INSERT: Authenticated users can insert
CREATE POLICY "Allow_Insert_Docs"
ON public.documents
FOR INSERT
WITH CHECK (
    auth.role() = 'authenticated'
);

-- DELETE: Owner, Uploader, or Admin
CREATE POLICY "Allow_Delete_Docs"
ON public.documents
FOR DELETE
USING (
    auth.role() = 'authenticated' AND (
        owner_id = auth.uid() OR 
        uploaded_by = auth.uid() OR 
        EXISTS (
            SELECT 1 FROM public.profiles 
            WHERE id = auth.uid() AND role IN ('Admin', 'HR Admin')
        )
    )
);

--------------------------------------------------------------------------------
-- 2. Storage Bucket
--------------------------------------------------------------------------------

-- Ensure 'documents' bucket exists and is public
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'documents', 
    'documents', 
    true, 
    10485760, -- 10MB
    NULL -- ALLOW ALL MIME TYPES (Important for fixing upload issues)
)
ON CONFLICT (id) DO UPDATE SET 
    public = true,
    file_size_limit = 10485760,
    allowed_mime_types = NULL; -- Reset to allow all types

--------------------------------------------------------------------------------
-- 3. Storage Policies
--------------------------------------------------------------------------------

-- Drop potentially conflicting storage policies
DROP POLICY IF EXISTS "Public Access to Documents" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated Upload to Documents" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated Delete Documents" ON storage.objects;
DROP POLICY IF EXISTS "Documents Upload" ON storage.objects;
DROP POLICY IF EXISTS "Documents Read" ON storage.objects;
DROP POLICY IF EXISTS "Documents Delete" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated uploads" ON storage.objects;

-- Create Permissive Policies for 'documents' bucket

-- READ: Public (since we use public URLs)
CREATE POLICY "Documents_Bucket_Read"
ON storage.objects FOR SELECT
USING ( bucket_id = 'documents' );

-- INSERT: Any authenticated user
CREATE POLICY "Documents_Bucket_Upload"
ON storage.objects FOR INSERT
WITH CHECK ( bucket_id = 'documents' AND auth.role() = 'authenticated' );

-- DELETE: Any authenticated user (for simplicity, or restrict to uploader if needed)
CREATE POLICY "Documents_Bucket_Delete"
ON storage.objects FOR DELETE
USING ( bucket_id = 'documents' AND auth.role() = 'authenticated' );

COMMIT;

SELECT 'Success: Documents module fixed.' as status;
