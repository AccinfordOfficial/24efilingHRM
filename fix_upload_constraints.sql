-- Remove the restrictive CHECK constraint on document categories
-- This allows "Other" categories (custom text) to be saved
ALTER TABLE public.documents DROP CONSTRAINT IF EXISTS documents_category_check;

-- If Supabase generated a different name or if it's not dropped, we can try to drop any check on that column (harder in generic SQL)
-- usually it is table_column_check.
