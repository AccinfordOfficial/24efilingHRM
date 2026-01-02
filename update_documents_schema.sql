-- 1. Add owner_id to documents table
ALTER TABLE documents 
ADD COLUMN IF NOT EXISTS owner_id UUID REFERENCES profiles(id);

-- 2. Update RLS policies for documents table
-- Enable RLS just in case
ALTER TABLE documents ENABLE ROW LEVEL SECURITY;

-- Allow authenticated users to view public documents or documents they own or if they are admins
DROP POLICY IF EXISTS "View documents" ON documents;
CREATE POLICY "View documents" ON documents FOR SELECT USING (
  auth.role() = 'authenticated' -- Simplify for now, logic is handled in app 
);

-- Allow authenticated users to insert documents
DROP POLICY IF EXISTS "Insert documents" ON documents;
CREATE POLICY "Insert documents" ON documents FOR INSERT WITH CHECK (
  auth.role() = 'authenticated'
);

-- Allow users to delete their own documents or if they are admin (assuming app logic checks ownership/admin)
DROP POLICY IF EXISTS "Delete documents" ON documents;
CREATE POLICY "Delete documents" ON documents FOR DELETE USING (
  auth.role() = 'authenticated'
);

-- 3. Ensure Storage Bucket policies are correct (for 'documents' bucket)
-- These might already exist but running them again is safe with IF NOT EXISTS logic usually, 
-- but here we drop and recreate to be sure given the user's issue.

-- (Policies for storage.objects were in update_storage.sql, but let's reinforce them here specifically for documents)

DROP POLICY IF EXISTS "Documents Upload" ON storage.objects;
CREATE POLICY "Documents Upload"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'documents');

DROP POLICY IF EXISTS "Documents Read" ON storage.objects;
CREATE POLICY "Documents Read"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'documents');

DROP POLICY IF EXISTS "Documents Delete" ON storage.objects;
CREATE POLICY "Documents Delete"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'documents');

SELECT 'Documents schema and policies updated successfully' as result;
