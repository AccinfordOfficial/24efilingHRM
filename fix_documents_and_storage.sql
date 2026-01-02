
BEGIN;

-- 1. Ensure 'documents' table exists and matches schema
CREATE TABLE IF NOT EXISTS public.documents (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    title TEXT NOT NULL,
    category TEXT NOT NULL,
    file_url TEXT NOT NULL,
    uploaded_by UUID REFERENCES auth.users(id),
    owner_id UUID REFERENCES public.profiles(id),
    access_level TEXT DEFAULT 'Private',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Ensure columns exist
DO $$
BEGIN
    ALTER TABLE public.documents ADD COLUMN IF NOT EXISTS title TEXT;
    ALTER TABLE public.documents ADD COLUMN IF NOT EXISTS category TEXT;
    ALTER TABLE public.documents ADD COLUMN IF NOT EXISTS file_url TEXT;
    ALTER TABLE public.documents ADD COLUMN IF NOT EXISTS uploaded_by UUID REFERENCES auth.users(id);
    ALTER TABLE public.documents ADD COLUMN IF NOT EXISTS owner_id UUID REFERENCES public.profiles(id);
    ALTER TABLE public.documents ADD COLUMN IF NOT EXISTS access_level TEXT;
EXCEPTION
    WHEN duplicate_column THEN RAISE NOTICE 'column already exists';
END $$;

ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;

-- 2. Drop existing policies to avoid conflicts
DROP POLICY IF EXISTS "Documents viewable by everyone" ON public.documents;
DROP POLICY IF EXISTS "Documents viewable by owner and admin" ON public.documents;
DROP POLICY IF EXISTS "Documents insertable by authenticated" ON public.documents;
DROP POLICY IF EXISTS "Documents deletable by owner and admin" ON public.documents;
DROP POLICY IF EXISTS "Allow_Read_Docs" ON public.documents;
DROP POLICY IF EXISTS "Allow_Insert_Docs" ON public.documents;
DROP POLICY IF EXISTS "Allow_Delete_Docs" ON public.documents;

-- 3. Create RLS Policies

-- READ: Owner can see, Uploader can see, Admin can see
CREATE POLICY "Allow_Read_Docs"
ON public.documents
FOR SELECT
USING (
    owner_id = auth.uid() OR 
    uploaded_by = auth.uid() OR 
    (SELECT role FROM public.profiles WHERE id = auth.uid()) IN ('Admin', 'HR Admin')
);

-- INSERT: Authenticated users can insert
CREATE POLICY "Allow_Insert_Docs"
ON public.documents
FOR INSERT
WITH CHECK (auth.role() = 'authenticated');

-- DELETE: Owner, Uploader, or Admin
CREATE POLICY "Allow_Delete_Docs"
ON public.documents
FOR DELETE
USING (
    owner_id = auth.uid() OR 
    uploaded_by = auth.uid() OR 
    (SELECT role FROM public.profiles WHERE id = auth.uid()) IN ('Admin', 'HR Admin')
);

-- 4. Storage Bucket Setup
-- Create 'documents' bucket if it doesn't exist
INSERT INTO storage.buckets (id, name, public)
VALUES ('documents', 'documents', true)
ON CONFLICT (id) DO UPDATE SET public = true;

-- 5. Storage Policies
-- Drop existing storage policies for documents
DROP POLICY IF EXISTS "Public Access to Documents" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated Upload to Documents" ON storage.objects;
DROP POLICY IF EXISTS "Owner Delete Documents" ON storage.objects;
DROP POLICY IF EXISTS "Give users access to own folder" ON storage.objects;

-- Allow Public Read (since we are using getPublicUrl)
CREATE POLICY "Public Access to Documents"
ON storage.objects FOR SELECT
USING ( bucket_id = 'documents' );

-- Allow Authenticated Upload
CREATE POLICY "Authenticated Upload to Documents"
ON storage.objects FOR INSERT
WITH CHECK ( bucket_id = 'documents' AND auth.role() = 'authenticated' );

-- Allow Delete (Owner/Admin - simplified to authenticated for now to avoid complex joins in storage policies)
CREATE POLICY "Authenticated Delete Documents"
ON storage.objects FOR DELETE
USING ( bucket_id = 'documents' AND auth.role() = 'authenticated' );

COMMIT;

NOTIFY pgrst, 'reload config';
