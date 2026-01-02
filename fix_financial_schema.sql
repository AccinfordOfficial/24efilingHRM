-- Add Financial Details Columns to profiles table if they don't exist
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS bank_name TEXT;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS account_number TEXT;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS ifsc_code TEXT;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS pan_number TEXT;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS tax_regime TEXT;

-- Verify columns exist
SELECT column_name 
FROM information_schema.columns 
WHERE table_name = 'profiles' 
AND column_name IN ('bank_name', 'account_number', 'ifsc_code', 'pan_number', 'tax_regime');
