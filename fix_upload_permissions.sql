-- 1. Ensure 'documents' bucket exists and is public
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'documents', 
  'documents', 
  true, 
  10485760, 
  ARRAY['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'image/png', 'image/jpeg']
)
ON CONFLICT (id) DO UPDATE SET public = true;

-- 2. Drop all conflicting policies for 'documents' bucket on storage.objects
DROP POLICY IF EXISTS "Documents Upload" ON storage.objects;
DROP POLICY IF EXISTS "Documents Read" ON storage.objects;
DROP POLICY IF EXISTS "Documents Delete" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated uploads to documents" ON storage.objects;
DROP POLICY IF EXISTS "Allow public read access to documents" ON storage.objects;
DROP POLICY IF EXISTS "Allow owner delete documents" ON storage.objects;
DROP POLICY IF EXISTS "Give me access" ON storage.objects; 

-- 3. Create clean, permissive policies for storage.objects
-- Allow any authenticated user to upload to 'documents' bucket
CREATE POLICY "Documents_Insert_Policy"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'documents');

-- Allow anyone (public) to read from 'documents' bucket (since we use public URLs)
CREATE POLICY "Documents_Select_Policy"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'documents');

-- Allow authenticated users to delete from 'documents' bucket
CREATE POLICY "Documents_Delete_Policy"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'documents');

-- 4. Ensure 'documents' TABLE policies are correct
ALTER TABLE documents ENABLE ROW LEVEL SECURITY;

-- Drop existing table policies to avoid duplicates
DROP POLICY IF EXISTS "View documents" ON documents;
DROP POLICY IF EXISTS "Insert documents" ON documents;
DROP POLICY IF EXISTS "Delete documents" ON documents;

-- Recreate Table Policies
-- Allow authenticated users to view all documents (or refine as needed, but this unblocks)
CREATE POLICY "Table_Documents_View"
ON documents FOR SELECT
USING (auth.role() = 'authenticated');

-- Allow authenticated users to insert documents
CREATE POLICY "Table_Documents_Insert"
ON documents FOR INSERT
WITH CHECK (auth.role() = 'authenticated');

-- Allow authenticated users to delete documents
CREATE POLICY "Table_Documents_Delete"
ON documents FOR DELETE
USING (auth.role() = 'authenticated');
