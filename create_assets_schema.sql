-- Create Assets Management Schema - Clean Slate

-- 1. Clean up existing (to avoid partial state errors)
DROP TABLE IF EXISTS asset_history;
DROP TABLE IF EXISTS assets;
DROP TYPE IF EXISTS asset_status;
DROP TYPE IF EXISTS asset_action_type;

-- 2. Types
CREATE TYPE asset_status AS ENUM ('Available', 'Assigned', 'Under Maintenance', 'Damaged', 'Lost', 'Retired');
CREATE TYPE asset_action_type AS ENUM ('Assigned', 'Returned', 'Maintenance', 'Damaged', 'Lost');

-- 3. Assets Table
CREATE TABLE assets (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    asset_tag TEXT NOT NULL UNIQUE, -- e.g. LAPTOP-005
    asset_name TEXT NOT NULL, -- "Dell XPS 15", "iPhone 13"
    category TEXT NOT NULL, -- Hardware, Software, Vehicle, etc.
    brand TEXT,
    model TEXT,
    serial_number TEXT,
    imei_number TEXT,
    specification TEXT,
    purchase_date DATE,
    purchase_cost NUMERIC(10, 2),
    warranty_expiry_date DATE,
    status asset_status DEFAULT 'Available',
    location TEXT, -- Branch or Office
    
    -- Assignment Info
    assigned_to UUID REFERENCES profiles(id),
    assigned_date DATE,
    return_date DATE, -- Expected return date
    assigned_by UUID REFERENCES profiles(id),
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 4. Asset History Table
CREATE TABLE asset_history (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    asset_id UUID REFERENCES assets(id) ON DELETE CASCADE,
    employee_id UUID REFERENCES profiles(id),
    action_type asset_action_type NOT NULL,
    action_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    remarks TEXT,
    processed_by UUID REFERENCES profiles(id)
);

-- 5. RLS Policies
ALTER TABLE assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE asset_history ENABLE ROW LEVEL SECURITY;

-- Admins can do everything
CREATE POLICY "Admins full access to assets" ON assets
    FOR ALL USING (is_admin());

CREATE POLICY "Admins full access to asset_history" ON asset_history
    FOR ALL USING (is_admin());

-- Employees can view assets assigned to them
CREATE POLICY "Employees view own assets" ON assets
    FOR SELECT USING (assigned_to = auth.uid());
    
CREATE POLICY "Employees view own asset history" ON asset_history
    FOR SELECT USING (employee_id = auth.uid());

-- 6. Indexes
CREATE INDEX idx_assets_assigned_to ON assets(assigned_to);
CREATE INDEX idx_assets_status ON assets(status);
CREATE INDEX idx_asset_history_asset_id ON asset_history(asset_id);

-- 7. Sample Data (Optional - specific for testing "Assign Asset")
INSERT INTO assets (asset_tag, asset_name, category, brand, model, status)
VALUES 
('LPT-001', 'MacBook Pro 16"', 'Hardware', 'Apple', 'M3 Pro', 'Available'),
('LPT-002', 'Dell XPS 15', 'Hardware', 'Dell', '9530', 'Available'),
('PHN-001', 'iPhone 15', 'Hardware', 'Apple', 'Std', 'Available')
ON CONFLICT (asset_tag) DO NOTHING;
