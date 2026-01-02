-- Onboarding Module Schema
-- RERUNNABLE SCRIPT: Drops existing tables to ensure schema matches latest definition.

-- 1. Cleanup (Drop in reverse order of dependency)
DROP TABLE IF EXISTS onboarding_activity;
DROP TABLE IF EXISTS onboarding_tasks;
DROP TABLE IF EXISTS onboarding_plans;
DROP TABLE IF EXISTS onboarding_template_tasks;
DROP TABLE IF EXISTS onboarding_templates;

-- 2. Onboarding Templates
CREATE TABLE onboarding_templates (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(255) NOT NULL,
  description TEXT,
  applicable_departments JSONB DEFAULT '[]'::jsonb, -- Array of department names
  created_by UUID REFERENCES profiles(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- 3. Onboarding Template Tasks (The blueprint tasks)
CREATE TABLE onboarding_template_tasks (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  template_id UUID REFERENCES onboarding_templates(id) ON DELETE CASCADE,
  task_name VARCHAR(255) NOT NULL,
  description TEXT,
  assigned_role VARCHAR(50) DEFAULT 'Employee', -- 'HR', 'Manager', 'IT', 'Employee'
  due_days INT DEFAULT 0, -- Days after joining
  require_evidence BOOLEAN DEFAULT FALSE,
  order_index INT DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 4. Employee Onboarding Plans (Links an employee to a template instance)
CREATE TABLE onboarding_plans (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  employee_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  template_id UUID REFERENCES onboarding_templates(id) ON DELETE SET NULL,
  status VARCHAR(20) DEFAULT 'IN_PROGRESS' CHECK (status IN ('PENDING', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED')),
  start_date DATE DEFAULT CURRENT_DATE,
  completed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 5. Employee Onboarding Tasks (Actual executable tasks)
CREATE TABLE onboarding_tasks (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  plan_id UUID REFERENCES onboarding_plans(id) ON DELETE CASCADE,
  employee_id UUID REFERENCES profiles(id) NOT NULL, -- The new joiner
  task_name VARCHAR(255) NOT NULL,
  description TEXT,
  assigned_to UUID REFERENCES profiles(id), -- Specific person responsible
  assigned_role VARCHAR(50), -- Kept for reference
  due_date DATE,
  status VARCHAR(20) DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'IN_PROGRESS', 'COMPLETED', 'OVERDUE', 'SKIPPED')),
  evidence_url TEXT,
  comments TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- Indexes
CREATE INDEX idx_onboarding_tasks_employee ON onboarding_tasks(employee_id);
CREATE INDEX idx_onboarding_tasks_plan ON onboarding_tasks(plan_id);
CREATE INDEX idx_onboarding_tasks_assigned ON onboarding_tasks(assigned_to);

-- RLS Policies

-- Templates
ALTER TABLE onboarding_templates ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage templates" ON onboarding_templates
  USING (exists (select 1 from profiles where id = auth.uid() and role IN ('Admin', 'HR Admin')));

ALTER TABLE onboarding_template_tasks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage template tasks" ON onboarding_template_tasks
  USING (exists (select 1 from profiles where id = auth.uid() and role IN ('Admin', 'HR Admin')));

-- Plans
ALTER TABLE onboarding_plans ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage plans" ON onboarding_plans
  USING (exists (select 1 from profiles where id = auth.uid() and role IN ('Admin', 'HR Admin')));

CREATE POLICY "Employees view own plan" ON onboarding_plans
  FOR SELECT USING (employee_id = auth.uid());
  
-- Tasks
ALTER TABLE onboarding_tasks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins manage all tasks" ON onboarding_tasks
  USING (exists (select 1 from profiles where id = auth.uid() and role IN ('Admin', 'HR Admin')));

CREATE POLICY "Users view assigned tasks" ON onboarding_tasks
  FOR SELECT USING (assigned_to = auth.uid() OR employee_id = auth.uid());

CREATE POLICY "Users update assigned tasks" ON onboarding_tasks
  FOR UPDATE USING (assigned_to = auth.uid() OR employee_id = auth.uid()); -- Allow both assigned user and employee to update (e.g. mark done)

-- Note: In 'Users update assigned tasks', we might want to restrict fields, but for now full update is OK.
