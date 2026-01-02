
-- Relaxed Policies for Debugging
-- This script simplifies RLS to rule out permission issues.

BEGIN;

-- 1. Ensure Documents policies are permissive for debugging
DROP POLICY IF EXISTS "Allow_Read_Docs" ON public.documents;
DROP POLICY IF EXISTS "Allow_Insert_Docs" ON public.documents;
DROP POLICY IF EXISTS "Allow_Delete_Docs" ON public.documents;

-- Create Open Policies
CREATE POLICY "Allow_Read_Docs"
ON public.documents FOR SELECT
USING (auth.role() = 'authenticated'); 

CREATE POLICY "Allow_Insert_Docs"
ON public.documents FOR INSERT
WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Allow_Delete_Docs"
ON public.documents FOR DELETE
USING (auth.role() = 'authenticated');

-- 2. Ensure Storage policies are permissive
DROP POLICY IF EXISTS "Documents_Bucket_Read" ON storage.objects;
DROP POLICY IF EXISTS "Documents_Bucket_Upload" ON storage.objects;
DROP POLICY IF EXISTS "Documents_Bucket_Delete" ON storage.objects;

-- Re-create
CREATE POLICY "Documents_Bucket_Read"
ON storage.objects FOR SELECT
USING ( bucket_id = 'documents' );

CREATE POLICY "Documents_Bucket_Upload"
ON storage.objects FOR INSERT
WITH CHECK ( bucket_id = 'documents' AND auth.role() = 'authenticated' );

CREATE POLICY "Documents_Bucket_Delete"
ON storage.objects FOR DELETE
USING ( bucket_id = 'documents' AND auth.role() = 'authenticated' );

-- 3. Ensure 'uploaded_by' works even if user ID not in auth.users (rare edge case, referencing profiles instead?)
-- Actually, let's checking the constraint.
-- If validation fails because auth.users is strict, we might need to handle it.
-- But for now, we assume authenticated users are in auth.users.

COMMIT;

SELECT 'Debug policies applied - Try uploading again.' as result;
