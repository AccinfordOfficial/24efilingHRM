
-- Fix Documents Center Functionality (Schema & Storage)

-- 1. Create Documents Table if not exists
CREATE TABLE IF NOT EXISTS documents (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title VARCHAR NOT NULL,
    category VARCHAR NOT NULL,
    file_url TEXT NOT NULL,
    uploaded_by UUID REFERENCES profiles(id),
    owner_id UUID REFERENCES profiles(id), -- If specific to an employee (e.g. payslip)
    access_level VARCHAR CHECK (access_level IN ('Public', 'Admin', 'Private')) DEFAULT 'Public',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. Enable RLS on Table
ALTER TABLE documents ENABLE ROW LEVEL SECURITY;

-- 3. RLS Policies for Table

-- Policy: Admins have full access
CREATE POLICY "Admins full access to documents" ON documents
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE profiles.id = auth.uid() 
            AND profiles.role IN ('Admin', 'HR Admin')
        )
    );

-- Policy: View access
-- Public: All authenticated users
-- Admin: Only Admins (covered above)
-- Private: Only owner or uploader
CREATE POLICY "View documents" ON documents
    FOR SELECT USING (
        (access_level = 'Public') OR
        (auth.uid() = owner_id) OR
        (auth.uid() = uploaded_by) OR
        (
            access_level = 'Admin' AND 
            EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('Admin', 'HR Admin'))
        )
    );

-- Policy: Insert/Update/Delete - Generally Admins, but also users for their own docs if needed
-- For now, let's allow authenticated users to insert (e.g. uploading personal docs), but restrictions might apply via UI
CREATE POLICY "Authenticated users can insert documents" ON documents
    FOR INSERT WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Users can delete own documents" ON documents
    FOR DELETE USING (auth.uid() = uploaded_by);

-- 4. Storage Bucket Setup
-- We need to ensure the 'documents' bucket exists.
-- Note: Creating buckets via SQL is possible if the `storage` extension and schema are available.

INSERT INTO storage.buckets (id, name, public)
VALUES ('documents', 'documents', true)
ON CONFLICT (id) DO NOTHING;

-- 5. Storage RLS Policies
-- Allow authenticated uploads
CREATE POLICY "Authenticated Users can upload documents" ON storage.objects
    FOR INSERT WITH CHECK (bucket_id = 'documents' AND auth.role() = 'authenticated');

-- Allow viewing
CREATE POLICY "Everyone can view documents" ON storage.objects
    FOR SELECT USING (bucket_id = 'documents');

-- Allow deleting own
CREATE POLICY "Users can delete own document files" ON storage.objects
    FOR DELETE USING (bucket_id = 'documents' AND auth.uid() = owner);
    
-- Fix indexes
CREATE INDEX IF NOT EXISTS idx_documents_category ON documents(category);
CREATE INDEX IF NOT EXISTS idx_documents_owner ON documents(owner_id);
