-- Fix Employee Deletion Issues
-- This script adds missing ON DELETE SET NULL/CASCADE constraints to ensure employees can be deleted without foreign key violations.

BEGIN;

-- 1. Payroll Records (generated_by)
ALTER TABLE public.payroll_records ADD COLUMN IF NOT EXISTS generated_by UUID;
ALTER TABLE public.payroll_records DROP CONSTRAINT IF EXISTS payroll_records_generated_by_fkey;
ALTER TABLE public.payroll_records 
    ADD CONSTRAINT payroll_records_generated_by_fkey 
    FOREIGN KEY (generated_by) 
    REFERENCES public.profiles(id) 
    ON DELETE SET NULL;

-- 2. Onboarding Templates (created_by)
ALTER TABLE public.onboarding_templates ADD COLUMN IF NOT EXISTS created_by UUID;
ALTER TABLE public.onboarding_templates DROP CONSTRAINT IF EXISTS onboarding_templates_created_by_fkey;
ALTER TABLE public.onboarding_templates 
    ADD CONSTRAINT onboarding_templates_created_by_fkey 
    FOREIGN KEY (created_by) 
    REFERENCES public.profiles(id) 
    ON DELETE SET NULL;

-- 3. Onboarding Tasks (employee_id - The new joiner)
-- We want pending tasks to be removed if the employee is deleted.
ALTER TABLE public.onboarding_tasks DROP CONSTRAINT IF EXISTS onboarding_tasks_employee_id_fkey;
ALTER TABLE public.onboarding_tasks 
    ADD CONSTRAINT onboarding_tasks_employee_id_fkey 
    FOREIGN KEY (employee_id) 
    REFERENCES public.profiles(id) 
    ON DELETE CASCADE;

-- 4. Onboarding Tasks (assigned_to - The manager/IT person)
-- If the assignee is deleted, keep the task but unassign it.
ALTER TABLE public.onboarding_tasks DROP CONSTRAINT IF EXISTS onboarding_tasks_assigned_to_fkey;
ALTER TABLE public.onboarding_tasks 
    ADD CONSTRAINT onboarding_tasks_assigned_to_fkey 
    FOREIGN KEY (assigned_to) 
    REFERENCES public.profiles(id) 
    ON DELETE SET NULL;

-- 5. Assets (assigned_by)
ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS assigned_by UUID;
ALTER TABLE public.assets DROP CONSTRAINT IF EXISTS assets_assigned_by_fkey;
ALTER TABLE public.assets 
    ADD CONSTRAINT assets_assigned_by_fkey 
    FOREIGN KEY (assigned_by) 
    REFERENCES public.profiles(id) 
    ON DELETE SET NULL;

-- 6. Asset History (processed_by)
ALTER TABLE public.asset_history ADD COLUMN IF NOT EXISTS processed_by UUID;
ALTER TABLE public.asset_history DROP CONSTRAINT IF EXISTS asset_history_processed_by_fkey;
ALTER TABLE public.asset_history 
    ADD CONSTRAINT asset_history_processed_by_fkey 
    FOREIGN KEY (processed_by) 
    REFERENCES public.profiles(id) 
    ON DELETE SET NULL;

-- 7. Performance Cycles (created_by)
ALTER TABLE public.performance_cycles ADD COLUMN IF NOT EXISTS created_by UUID;
ALTER TABLE public.performance_cycles DROP CONSTRAINT IF EXISTS performance_cycles_created_by_fkey;
ALTER TABLE public.performance_cycles 
    ADD CONSTRAINT performance_cycles_created_by_fkey 
    FOREIGN KEY (created_by) 
    REFERENCES public.profiles(id) 
    ON DELETE SET NULL;

-- 8. Performance Goals (manager_id, created_by)
ALTER TABLE public.performance_goals ADD COLUMN IF NOT EXISTS manager_id UUID;
ALTER TABLE public.performance_goals ADD COLUMN IF NOT EXISTS created_by UUID;

ALTER TABLE public.performance_goals DROP CONSTRAINT IF EXISTS performance_goals_manager_id_fkey;
ALTER TABLE public.performance_goals 
    ADD CONSTRAINT performance_goals_manager_id_fkey 
    FOREIGN KEY (manager_id) 
    REFERENCES public.profiles(id) 
    ON DELETE SET NULL;

ALTER TABLE public.performance_goals DROP CONSTRAINT IF EXISTS performance_goals_created_by_fkey;
ALTER TABLE public.performance_goals 
    ADD CONSTRAINT performance_goals_created_by_fkey 
    FOREIGN KEY (created_by) 
    REFERENCES public.profiles(id) 
    ON DELETE SET NULL;

-- 9. Performance Final Scores (finalized_by)
ALTER TABLE public.performance_final_scores ADD COLUMN IF NOT EXISTS finalized_by UUID;
ALTER TABLE public.performance_final_scores DROP CONSTRAINT IF EXISTS performance_final_scores_finalized_by_fkey;
ALTER TABLE public.performance_final_scores 
    ADD CONSTRAINT performance_final_scores_finalized_by_fkey 
    FOREIGN KEY (finalized_by) 
    REFERENCES public.profiles(id) 
    ON DELETE SET NULL;

-- 10. Documents (uploaded_by / owner_id)
-- Handle 'uploaded_by' if it exists
DO $$ 
BEGIN 
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'documents' AND column_name = 'uploaded_by') THEN
        ALTER TABLE public.documents DROP CONSTRAINT IF EXISTS documents_uploaded_by_fkey;
        ALTER TABLE public.documents 
            ADD CONSTRAINT documents_uploaded_by_fkey 
            FOREIGN KEY (uploaded_by) 
            REFERENCES public.profiles(id) 
            ON DELETE SET NULL; -- Keep docs but remove user ref
    END IF;
END $$;

-- Handle 'owner_id' if it exists (some schemas might use this)
DO $$ 
BEGIN 
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'documents' AND column_name = 'owner_id') THEN
        ALTER TABLE public.documents DROP CONSTRAINT IF EXISTS documents_owner_id_fkey;
        ALTER TABLE public.documents 
            ADD CONSTRAINT documents_owner_id_fkey 
            FOREIGN KEY (owner_id) 
            REFERENCES public.profiles(id) 
            ON DELETE CASCADE; -- Delete personal docs
    END IF;
END $$;

-- 11. Tasks (user_id)
-- Ensure tasks are deleted with user
ALTER TABLE public.tasks ADD COLUMN IF NOT EXISTS user_id UUID;
ALTER TABLE public.tasks DROP CONSTRAINT IF EXISTS tasks_user_id_fkey;
ALTER TABLE public.tasks 
    ADD CONSTRAINT tasks_user_id_fkey 
    FOREIGN KEY (user_id) 
    REFERENCES public.profiles(id) 
    ON DELETE CASCADE;

-- 12. Assets (assigned_to)
-- Unassign assets when user is deleted
ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS assigned_to UUID;
ALTER TABLE public.assets DROP CONSTRAINT IF EXISTS assets_assigned_to_fkey;
ALTER TABLE public.assets 
    ADD CONSTRAINT assets_assigned_to_fkey 
    FOREIGN KEY (assigned_to) 
    REFERENCES public.profiles(id) 
    ON DELETE SET NULL;

-- 13. Ensure delete_user_completely RPC is defined/updated
CREATE OR REPLACE FUNCTION delete_user_completely(target_user_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- 1. Check if the executor is an Admin
  IF NOT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role IN ('Admin', 'HR Admin')
  ) THEN
    RAISE EXCEPTION 'Access denied. Only Admins can delete users.';
  END IF;

  -- 2. Delete from auth.users (Cascades to profiles)
  DELETE FROM auth.users WHERE id = target_user_id;
  
  -- Fallback: If cascade fails or profile remains (unlikely with correct schema), force delete profile
  DELETE FROM public.profiles WHERE id = target_user_id;
END;
$$;

COMMIT;

SELECT 'Employee deletion constraints fixed successfully' as result;
