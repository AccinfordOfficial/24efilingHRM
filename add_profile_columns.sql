-- Add Personal Info Columns
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS current_address TEXT;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS permanent_address TEXT;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS emergency_contact_name TEXT;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS emergency_contact_phone TEXT;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS emergency_contact_relation TEXT;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS date_of_birth DATE;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS gender TEXT;

-- Add Financial Info Columns
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS bank_name TEXT;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS account_number TEXT;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS ifsc_code TEXT;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS pan_number TEXT;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS tax_regime TEXT;

-- Grant permissions just in case (though RLS handles rows, sometimes column grants are needed if strictly configured)
GRANT ALL ON profiles TO authenticated;
GRANT ALL ON profiles TO service_role;
