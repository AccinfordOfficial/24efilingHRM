-- Ensure candidates table has all required columns
ALTER TABLE candidates ADD COLUMN IF NOT EXISTS source TEXT;
ALTER TABLE candidates ADD COLUMN IF NOT EXISTS resume_url TEXT;
ALTER TABLE candidates ADD COLUMN IF NOT EXISTS phone TEXT;
ALTER TABLE candidates ADD COLUMN IF NOT EXISTS rating INTEGER CHECK (rating >= 1 AND rating <= 5);
ALTER TABLE candidates ADD COLUMN IF NOT EXISTS notes TEXT;

-- Refresh schema cache (implicit by DDL)
NOTIFY pgrst, 'reload config';

SELECT 'Candidates schema fixed' as result;
