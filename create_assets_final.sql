-- Create Assets Management Schema - Final Version matching User Request

-- 1. Clean up existing tables and types to ensure clean slate
DROP FUNCTION IF EXISTS assign_asset;
DROP FUNCTION IF EXISTS return_asset;
DROP TABLE IF EXISTS asset_assignments CASCADE;
DROP TABLE IF EXISTS assets CASCADE;
DROP TYPE IF EXISTS asset_status CASCADE;

-- 2. Types
-- Status: In Stock, Assigned, Damaged, Lost
CREATE TYPE asset_status AS ENUM ('in_stock', 'assigned', 'damaged', 'lost');

-- 3. Assets Table
CREATE TABLE assets (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR NOT NULL,
    category VARCHAR NOT NULL, -- Laptop, Mobile, ID Card, etc.
    serial_no VARCHAR NOT NULL UNIQUE, -- Unique Asset Tag / Serial Number
    purchase_date DATE,
    status asset_status DEFAULT 'in_stock',
    description TEXT, -- Remarks / Description
    is_deleted BOOLEAN DEFAULT FALSE, -- Soft delete support
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 4. Asset Assignments Table (History)
CREATE TABLE asset_assignments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    asset_id UUID REFERENCES assets(id), -- No Cascade Delete to prevent history loss
    employee_id UUID REFERENCES profiles(id),
    assign_date DATE DEFAULT CURRENT_DATE,
    return_date DATE, -- Null if currently assigned
    condition_assign VARCHAR, -- Condition at Assigment (New / Good / Fair / Damaged)
    condition_return VARCHAR, -- Condition on Return
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 5. Row Level Security (RLS)
ALTER TABLE assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE asset_assignments ENABLE ROW LEVEL SECURITY;

-- Helper policy for Admins (Admin or HR Admin)
CREATE POLICY "Admins full access to assets" ON assets
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE profiles.id = auth.uid() 
            AND profiles.role IN ('Admin', 'HR Admin')
        )
    );

CREATE POLICY "Employees view assigned assets" ON assets
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM asset_assignments 
            WHERE asset_assignments.asset_id = assets.id 
            AND asset_assignments.employee_id = auth.uid()
            AND asset_assignments.return_date IS NULL
        )
    );

CREATE POLICY "Admins full access to assignments" ON asset_assignments
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE profiles.id = auth.uid() 
            AND profiles.role IN ('Admin', 'HR Admin')
        )
    );

CREATE POLICY "Employees view own assignments" ON asset_assignments
    FOR SELECT USING (employee_id = auth.uid());

-- 6. Indexes for performance
CREATE INDEX idx_assets_serial_no ON assets(serial_no);
CREATE INDEX idx_assets_status ON assets(status);
CREATE INDEX idx_asset_assignments_asset_id ON asset_assignments(asset_id);
CREATE INDEX idx_asset_assignments_employee_id ON asset_assignments(employee_id);
CREATE INDEX idx_asset_assignments_return_date ON asset_assignments(return_date);

-- 7. Constraints
-- Ensure only one active assignment per asset
CREATE UNIQUE INDEX idx_active_assignment ON asset_assignments (asset_id) WHERE return_date IS NULL;

-- 8. RPC Functions for Atomic Operations

-- Assign Asset
CREATE OR REPLACE FUNCTION assign_asset(
    p_asset_id UUID,
    p_employee_id UUID,
    p_assign_date DATE,
    p_condition VARCHAR,
    p_notes TEXT
) RETURNS JSON AS $$
DECLARE
    v_assignment_id UUID;
BEGIN
    -- Check if asset is available
    IF NOT EXISTS (SELECT 1 FROM assets WHERE id = p_asset_id AND status = 'in_stock') THEN
        RAISE EXCEPTION 'Asset is not available for assignment.';
    END IF;

    -- Update asset status
    UPDATE assets SET status = 'assigned' WHERE id = p_asset_id;

    -- Create assignment record
    INSERT INTO asset_assignments (asset_id, employee_id, assign_date, condition_assign, notes)
    VALUES (p_asset_id, p_employee_id, p_assign_date, p_condition, p_notes)
    RETURNING id INTO v_assignment_id;

    RETURN json_build_object('assignment_id', v_assignment_id);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Return Asset
CREATE OR REPLACE FUNCTION return_asset(
    p_asset_id UUID,
    p_return_date DATE,
    p_condition_return VARCHAR,
    p_notes TEXT,
    p_new_status asset_status
) RETURNS JSON AS $$
DECLARE
    v_assignment_id UUID;
BEGIN
    -- Find active assignment
    SELECT id INTO v_assignment_id
    FROM asset_assignments
    WHERE asset_id = p_asset_id AND return_date IS NULL;

    IF v_assignment_id IS NULL THEN
        RAISE EXCEPTION 'No active assignment found for this asset.';
    END IF;

    -- Update assignment
    UPDATE asset_assignments 
    SET return_date = p_return_date,
        condition_return = p_condition_return,
        notes = COALESCE(notes, '') || E'\n[Return]: ' || p_notes
    WHERE id = v_assignment_id;

    -- Update asset status
    UPDATE assets SET status = p_new_status WHERE id = p_asset_id;

    RETURN json_build_object('success', true);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
