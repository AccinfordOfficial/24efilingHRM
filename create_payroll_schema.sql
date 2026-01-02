
-- Create salary_structures table
CREATE TABLE IF NOT EXISTS salary_structures (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    employee_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    basic_salary NUMERIC(10, 2) DEFAULT 0,
    hra NUMERIC(10, 2) DEFAULT 0,
    special_allowance NUMERIC(10, 2) DEFAULT 0,
    conveyance NUMERIC(10, 2) DEFAULT 0,
    other_allowances NUMERIC(10, 2) DEFAULT 0,
    pf_employee NUMERIC(10, 2) DEFAULT 0, -- Employee contribution
    pf_employer NUMERIC(10, 2) DEFAULT 0, -- Employer contribution
    esi_employee NUMERIC(10, 2) DEFAULT 0,
    esi_employer NUMERIC(10, 2) DEFAULT 0,
    professional_tax NUMERIC(10, 2) DEFAULT 0,
    tds NUMERIC(10, 2) DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()),
    UNIQUE(employee_id)
);

-- Create payroll_records table (The main "Payslip" header)
CREATE TABLE IF NOT EXISTS payroll_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    employee_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
    pay_period_month VARCHAR(20) NOT NULL, -- e.g., "October"
    pay_period_year INTEGER NOT NULL, -- e.g., 2024
    
    -- Attendance Snapshot
    total_working_days NUMERIC(4, 1) DEFAULT 30,
    present_days NUMERIC(4, 1) DEFAULT 0,
    leave_days NUMERIC(4, 1) DEFAULT 0,
    lop_days NUMERIC(4, 1) DEFAULT 0,
    
    -- Calculated Totals
    gross_salary NUMERIC(12, 2) DEFAULT 0,
    total_deductions NUMERIC(12, 2) DEFAULT 0,
    net_salary NUMERIC(12, 2) DEFAULT 0,
    net_salary_words TEXT,
    
    status VARCHAR(20) DEFAULT 'GENERATED' CHECK (status IN ('GENERATED', 'PAID', 'PENDING')),
    payment_date DATE,
    transaction_ref VARCHAR(100),
    remarks TEXT,
    
    generated_by UUID REFERENCES profiles(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- Create payroll_earnings table
CREATE TABLE IF NOT EXISTS payroll_earnings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    payroll_id UUID REFERENCES payroll_records(id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL,
    amount NUMERIC(10, 2) DEFAULT 0
);

-- Create payroll_deductions table
CREATE TABLE IF NOT EXISTS payroll_deductions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    payroll_id UUID REFERENCES payroll_records(id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL,
    amount NUMERIC(10, 2) DEFAULT 0
);

-- Create payslip_documents table (For storing the PDF URL)
CREATE TABLE IF NOT EXISTS payslip_documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    payroll_id UUID REFERENCES payroll_records(id) ON DELETE CASCADE,
    file_url TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- Enable RLS
ALTER TABLE salary_structures ENABLE ROW LEVEL SECURITY;
ALTER TABLE payroll_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE payroll_earnings ENABLE ROW LEVEL SECURITY;
ALTER TABLE payroll_deductions ENABLE ROW LEVEL SECURITY;
ALTER TABLE payslip_documents ENABLE ROW LEVEL SECURITY;

-- Policies

-- Salary Structures: Admins can view/edit all. Employees can view their own (maybe? usually private).
CREATE POLICY "Admins can manage salary structures" ON salary_structures
    FOR ALL USING (
        (SELECT role FROM profiles WHERE id = auth.uid()) IN ('Admin', 'HR Admin')
    );
    
-- Payroll Records: Admins manage all. Employees view their own.
CREATE POLICY "Admins manage payroll" ON payroll_records
    FOR ALL USING (
        (SELECT role FROM profiles WHERE id = auth.uid()) IN ('Admin', 'HR Admin')
    );

CREATE POLICY "Employees view own payroll" ON payroll_records
    FOR SELECT USING (
        employee_id = auth.uid()
    );

-- Earnings/Deductions: Same as records
CREATE POLICY "Admins manage earnings" ON payroll_earnings
    FOR ALL USING (
        (SELECT role FROM profiles WHERE id = auth.uid()) IN ('Admin', 'HR Admin')
    );

CREATE POLICY "Employees view own earnings" ON payroll_earnings
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM payroll_records 
            WHERE payroll_records.id = payroll_earnings.payroll_id 
            AND payroll_records.employee_id = auth.uid()
        )
    );

CREATE POLICY "Admins manage deductions" ON payroll_deductions
    FOR ALL USING (
        (SELECT role FROM profiles WHERE id = auth.uid()) IN ('Admin', 'HR Admin')
    );

CREATE POLICY "Employees view own deductions" ON payroll_deductions
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM payroll_records 
            WHERE payroll_records.id = payroll_deductions.payroll_id 
            AND payroll_records.employee_id = auth.uid()
        )
    );

-- Documents
CREATE POLICY "Admins manage payslips" ON payslip_documents
    FOR ALL USING (
        (SELECT role FROM profiles WHERE id = auth.uid()) IN ('Admin', 'HR Admin')
    );

CREATE POLICY "Employees view own payslips" ON payslip_documents
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM payroll_records 
            WHERE payroll_records.id = payslip_documents.payroll_id 
            AND payroll_records.employee_id = auth.uid()
        )
    );

-- Bucket policy for 'documents' is largely permissive or already set, but we might want a 'payslips' folder or bucket.
-- For now, we'll assume 'documents' bucket is used, or a new 'payslips' bucket.
-- Let's create a 'payslips' bucket just in case.
INSERT INTO storage.buckets (id, name, public) VALUES ('payslips', 'payslips', true) ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Public Access Payslips" ON storage.objects FOR SELECT USING ( bucket_id = 'payslips' );
CREATE POLICY "Auth Upload Payslips" ON storage.objects FOR INSERT TO authenticated WITH CHECK ( bucket_id = 'payslips' );
