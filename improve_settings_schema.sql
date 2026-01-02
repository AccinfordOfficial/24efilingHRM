-- Improvements for Settings and Profile functionality

-- 1. Add notification_preferences to profiles if not exists
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS notification_preferences JSONB DEFAULT '{"tasks": {"email": true, "in_app": true}, "leave_requests": {"email": true, "in_app": true}, "company_news": {"email": true, "in_app": true}, "performance_reviews": {"email": false, "in_app": true}}'::jsonb;

-- 2. Ensure phone column exists (it might be missing in some versions)
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS phone TEXT;

-- 3. Create organization_settings table for Admin "Settings"
CREATE TABLE IF NOT EXISTS organization_settings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    company_name TEXT NOT NULL DEFAULT 'My Company',
    company_logo TEXT, -- URL to logo
    contact_email TEXT,
    contact_phone TEXT,
    address TEXT,
    website TEXT,
    tax_id TEXT,
    default_currency TEXT DEFAULT 'USD',
    default_timezone TEXT DEFAULT 'UTC',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- 4. RLS for organization_settings
ALTER TABLE organization_settings ENABLE ROW LEVEL SECURITY;

-- Admins can do everything
DROP POLICY IF EXISTS "Admins can manage organization settings" ON organization_settings;
CREATE POLICY "Admins can manage organization settings" ON organization_settings
    FOR ALL
    USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('Admin', 'HR Admin')));

-- Everyone can read
DROP POLICY IF EXISTS "Everyone can read organization settings" ON organization_settings;
CREATE POLICY "Everyone can read organization settings" ON organization_settings
    FOR SELECT
    USING (true);

-- 5. Insert default organization settings if empty
INSERT INTO organization_settings (company_name)
SELECT 'My Company'
WHERE NOT EXISTS (SELECT 1 FROM organization_settings);
