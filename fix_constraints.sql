-- Remove the restrictive category check constraint to allow custom document types
ALTER TABLE documents DROP CONSTRAINT IF EXISTS documents_category_check;

-- Verify the constraint is gone (This is just information, won't error if run)
SELECT conname
FROM pg_constraint
WHERE conname = 'documents_category_check';
