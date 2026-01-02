-- Helper to safely drop and add foreign key constraints with ON DELETE CASCADE or SET NULL

BEGIN;

-- 1. Leave Requests
ALTER TABLE public.leave_requests DROP CONSTRAINT IF EXISTS leave_requests_employee_id_fkey;
ALTER TABLE public.leave_requests 
  ADD CONSTRAINT leave_requests_employee_id_fkey 
  FOREIGN KEY (employee_id) 
  REFERENCES public.profiles(id) 
  ON DELETE CASCADE;

-- 2. Timesheets (Old & New)
ALTER TABLE public.timesheets DROP CONSTRAINT IF EXISTS timesheets_employee_id_fkey;
ALTER TABLE public.timesheets 
  ADD CONSTRAINT timesheets_employee_id_fkey 
  FOREIGN KEY (employee_id) 
  REFERENCES public.profiles(id) 
  ON DELETE CASCADE;

ALTER TABLE public.timesheet_entries DROP CONSTRAINT IF EXISTS timesheet_entries_employee_id_fkey;
ALTER TABLE public.timesheet_entries 
  ADD CONSTRAINT timesheet_entries_employee_id_fkey 
  FOREIGN KEY (employee_id) 
  REFERENCES public.profiles(id) 
  ON DELETE CASCADE;

-- 2b. Timesheet Entries (cascade from timesheet if old relation exists)
ALTER TABLE public.timesheet_entries DROP CONSTRAINT IF EXISTS timesheet_entries_timesheet_id_fkey;
-- (Assuming we moved away from this relation in new schema, but keeping safe drop)

-- 3. Tasks
ALTER TABLE public.tasks DROP CONSTRAINT IF EXISTS tasks_user_id_fkey;
ALTER TABLE public.tasks 
  ADD CONSTRAINT tasks_user_id_fkey 
  FOREIGN KEY (user_id) 
  REFERENCES public.profiles(id) 
  ON DELETE CASCADE;

-- 4. Notifications
ALTER TABLE public.notifications DROP CONSTRAINT IF EXISTS notifications_user_id_fkey;
ALTER TABLE public.notifications 
  ADD CONSTRAINT notifications_user_id_fkey 
  FOREIGN KEY (user_id) 
  REFERENCES public.profiles(id) 
  ON DELETE CASCADE;

-- 5. Assets (Set NULL instead of delete)
ALTER TABLE public.assets DROP CONSTRAINT IF EXISTS assets_assigned_to_fkey;
ALTER TABLE public.assets 
  ADD CONSTRAINT assets_assigned_to_fkey 
  FOREIGN KEY (assigned_to) 
  REFERENCES public.profiles(id) 
  ON DELETE SET NULL;
  
ALTER TABLE public.asset_history DROP CONSTRAINT IF EXISTS asset_history_employee_id_fkey;
ALTER TABLE public.asset_history
  ADD CONSTRAINT asset_history_employee_id_fkey
  FOREIGN KEY (employee_id)
  REFERENCES public.profiles(id)
  ON DELETE SET NULL;

-- 6. Onboarding Plans
ALTER TABLE public.onboarding_plans DROP CONSTRAINT IF EXISTS onboarding_plans_employee_id_fkey;
ALTER TABLE public.onboarding_plans 
  ADD CONSTRAINT onboarding_plans_employee_id_fkey 
  FOREIGN KEY (employee_id) 
  REFERENCES public.profiles(id) 
  ON DELETE CASCADE;

-- 6b. Onboarding Tasks (Cascade from Plan)
ALTER TABLE public.onboarding_tasks DROP CONSTRAINT IF EXISTS onboarding_tasks_plan_id_fkey;
ALTER TABLE public.onboarding_tasks 
  ADD CONSTRAINT onboarding_tasks_plan_id_fkey 
  FOREIGN KEY (plan_id) 
  REFERENCES public.onboarding_plans(id) 
  ON DELETE CASCADE;

-- 7. Documents
ALTER TABLE public.documents DROP CONSTRAINT IF EXISTS documents_owner_id_fkey;
ALTER TABLE public.documents 
  ADD CONSTRAINT documents_owner_id_fkey 
  FOREIGN KEY (owner_id) 
  REFERENCES public.profiles(id) 
  ON DELETE CASCADE;

-- 8. Performance Management
ALTER TABLE public.performance_goals DROP CONSTRAINT IF EXISTS performance_goals_owner_id_fkey;
ALTER TABLE public.performance_goals
  ADD CONSTRAINT performance_goals_owner_id_fkey
  FOREIGN KEY (owner_id)
  REFERENCES public.profiles(id)
  ON DELETE CASCADE;

ALTER TABLE public.performance_reviews DROP CONSTRAINT IF EXISTS performance_reviews_reviewer_id_fkey;
ALTER TABLE public.performance_reviews
  ADD CONSTRAINT performance_reviews_reviewer_id_fkey
  FOREIGN KEY (reviewer_id)
  REFERENCES public.profiles(id)
  ON DELETE CASCADE;

ALTER TABLE public.performance_final_scores DROP CONSTRAINT IF EXISTS performance_final_scores_employee_id_fkey;
ALTER TABLE public.performance_final_scores
  ADD CONSTRAINT performance_final_scores_employee_id_fkey
  FOREIGN KEY (employee_id)
  REFERENCES public.profiles(id)
  ON DELETE CASCADE;

-- 9. Attendance
ALTER TABLE public.attendance_logs DROP CONSTRAINT IF EXISTS attendance_logs_employee_id_fkey;
ALTER TABLE public.attendance_logs
  ADD CONSTRAINT attendance_logs_employee_id_fkey
  FOREIGN KEY (employee_id)
  REFERENCES public.profiles(id)
  ON DELETE CASCADE;

ALTER TABLE public.attendance_punches DROP CONSTRAINT IF EXISTS attendance_punches_employee_id_fkey;
ALTER TABLE public.attendance_punches
  ADD CONSTRAINT attendance_punches_employee_id_fkey
  FOREIGN KEY (employee_id)
  REFERENCES public.profiles(id)
  ON DELETE CASCADE;

-- 10. Profiles Self-Reference (Manager)
ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_manager_id_fkey;
ALTER TABLE public.profiles 
  ADD CONSTRAINT profiles_manager_id_fkey 
  FOREIGN KEY (manager_id) 
  REFERENCES public.profiles(id) 
  ON DELETE SET NULL;


-- Function to fully delete a user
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
