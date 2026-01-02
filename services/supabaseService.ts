

// Re-export supabase client instance for direct usage if needed
export { supabase } from './supabase';
import { createClient } from '@supabase/supabase-js';
import { supabase, supabaseUrl, supabaseAnonKey } from './supabase';
import type {
    UserRole,
    Profile,
    PerformanceCycle,
    Timesheet,
    TimesheetEntry,
    News,
    LeaveRequest,
    Asset,
    Task,
    Notification,
    OnboardingPlan,
    OnboardingTask,
    JobOpening,
    PayrollRecord,
    PayrollItem,
    SalaryStructure,
    PayslipDocument,
    Candidate,
    Document,
    Survey,
    SurveyResponse,
    LeaveType,
    Holiday,
    Interview,
    PerformanceGoal,
    PerformanceReview,
    PerformanceFinalScore,
    AttendanceLog,
    CandidateHistory,
    Offer,
    AssetStatus,
    AssetAssignment,
    OnboardingTemplate,
    OnboardingTemplateTask,
    OrganizationSettings
} from '../types';

// --- Auth ---

export const login = async (email: string, password: string, expectedRoles: UserRole[]) => {
    console.log(`Attempting login for ${email} with roles ${expectedRoles.join(', ')}`);

    let signInData;
    let signInError;
    let attempt = 0;
    const maxRetries = 3;

    while (attempt < maxRetries) {
        try {
            const result = await supabase.auth.signInWithPassword({ email, password });
            signInData = result.data;
            signInError = result.error;

            if (!signInError && signInData.user) {
                break; // Success
            }

            if (signInError && signInError.message.includes('Invalid login credentials')) {
                // Don't retry on wrong password
                throw new Error(signInError.message);
            }

            throw new Error(signInError?.message || 'Unknown error');
        } catch (err: any) {
            // If invalid credentials, stop immediately
            if (err.message.includes('Invalid login credentials')) {
                throw err;
            }

            attempt++;
            console.warn(`Login attempt ${attempt} failed: ${err.message}`);
            if (attempt >= maxRetries) {
                if (signInError) throw new Error(signInError.message);
                throw err;
            }
            // Wait before retry
            await new Promise(resolve => setTimeout(resolve, 1000 * attempt));
        }
    }

    if (signInError) {
        console.error('Sign-in error:', signInError);
        throw new Error(signInError.message);
    }

    if (!signInData?.user) {
        console.error('Sign-in successful but no user returned');
        throw new Error('Login failed, no user found.');
    }

    console.log('Auth successful, fetching profile for:', signInData.user.id);
    // Use the comprehensive ensureUserProfile to handle fetching and potential fallback creation
    const profile = await ensureUserProfile(signInData.user);

    if (!profile) {
        // DO NOT sign out here. Let the App handle the missing profile state (Connection Error screen).
        // This prevents the "flash and logout" experience and allows retrying.
        console.warn('Login: Profile missing after ensure attempts. Proceeding with session but no profile.');
        // We still throw to notify the caller (LoginModal), but consistency is handled by App listener.
        // Actually, if we return here, LoginModal closes, and App shows "Connection Error".
        return { user: signInData.user, profile: null };
    }

    const userRole = profile.role as UserRole;
    if (!expectedRoles.includes(userRole)) {
        console.warn(`Role mismatch. User has ${profile.role}, expected one of: ${expectedRoles.join(', ')}`);
        await supabase.auth.signOut(); // Role mismatch is a security/logic fail, so we should sign out.
        throw new Error(`Access denied. You are logged in as a ${profile.role} but tried to access the ${expectedRoles[0]} portal.`);
    }

    console.log('Login successful');
    return { user: signInData.user, profile };
};

export const ensureUserProfile = async (user: any): Promise<Profile | null> => {
    let profile = await getUserProfile(user.id);

    if (!profile) {
        console.warn('Profile not found for authenticated user. Attempting to create one...');
        const meta = user.user_metadata || {};
        const role = meta.role || 'Employee';

        // Full profile payload
        const newProfile = {
            id: user.id,
            email: user.email,
            first_name: meta.first_name || 'User',
            last_name: meta.last_name || '',
            role: role as UserRole,
            status: 'ACTIVE',
            job_title: role === 'Admin' ? 'Administrator' : 'Employee',
            department: role === 'Admin' ? 'Administration' : 'General',
            created_at: new Date().toISOString(),
        };

        const { error: createError } = await supabase.from('profiles').insert([newProfile]);

        if (createError) {
            console.warn('Initial profile creation failed:', createError);

            // Fallback: Try minimal profile if headers/columns are missing in DB
            if (createError.code === '42703' || createError.message?.includes('column') || createError.message?.includes('does not exist')) {
                console.log('Attempting minimal profile creation due to missing columns...');
                const minimalProfile = {
                    id: user.id,
                    email: user.email,
                    first_name: meta.first_name || 'User',
                    last_name: meta.last_name || '',
                    role: role as UserRole,
                    status: 'ACTIVE',
                    created_at: new Date().toISOString()
                };

                const { error: fallbackError } = await supabase.from('profiles').insert([minimalProfile]);
                if (fallbackError) {
                    console.error('Fallback profile creation also failed:', fallbackError);
                    return null;
                }
            } else if (createError.code === '23505') {
                // Duplicate key means it exists now (race condition), just fetch it.
                console.log('Profile exists (race condition), fetching...');
            } else {
                console.error('Failed to create profile (non-schema error):', createError);
                return null;
            }
        }

        // Fetch again to be sure (wait a moment for propagation)
        await new Promise(r => setTimeout(r, 500));
        profile = await getUserProfile(user.id);
    }
    return profile;
};

export const logout = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) console.error('Error logging out:', error.message);
};

// --- Admin Auth Management ---

export const adminCreateAccount = async (userId: string, email: string, password: string) => {
    const { error } = await supabase.rpc('admin_create_user_for_profile', {
        target_id: userId,
        user_email: email,
        user_password: password
    });
    if (error) throw new Error(error.message);
};

export const adminUpdatePassword = async (userId: string, password: string) => {
    const { error } = await supabase.rpc('admin_update_password', {
        target_id: userId,
        new_password: password
    });
    if (error) throw new Error(error.message);
};

export const adminDeletePassword = async (userId: string) => {
    const { error } = await supabase.rpc('admin_delete_password', {
        target_id: userId
    });
    if (error) throw new Error(error.message);
};

export type AdminRegistrationPayload = {
    email: string;
    password: string;
    first_name: string;
    last_name: string;
};

export const registerAdmin = async (payload: AdminRegistrationPayload) => {
    // Note: In a real app, admin registration should be an invite-only system or protected.
    // For this implementation, we allow self-registration for the first admin.
    const { data, error } = await supabase.auth.signUp({
        email: payload.email,
        password: payload.password,
        options: {
            data: {
                first_name: payload.first_name,
                last_name: payload.last_name,
                role: 'Admin' // Assign role during sign-up
            }
        }
    });

    if (error) throw new Error(error.message);
    if (!data.user) throw new Error('Registration failed.');

    // Explicitly create profile to ensure it exists for login
    // Using upsert to handle case where trigger might have already created it
    const { error: profileError } = await supabase.from('profiles').upsert({
        id: data.user.id,
        email: payload.email,
        first_name: payload.first_name,
        last_name: payload.last_name,
        role: 'Admin',
        status: 'ACTIVE',
        job_title: 'Administrator',
        department: 'Administration',
        created_at: new Date().toISOString(),
    });

    if (profileError) {
        console.error('Error creating admin profile:', profileError);
        // We don't throw here if we want to allow the user to check their email, 
        // but if profile is missing, login will fail.
        // It is better to fail registration if profile cannot be created.
        throw new Error('User created but failed to set up profile: ' + profileError.message);
    }

    return data.user;
};

export const sendPasswordResetEmail = async (email: string) => {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: window.location.origin, // URL to redirect to after password reset
    });
    if (error) throw new Error(error.message);
};

export const updatePassword = async (newPassword: string) => {
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) throw new Error(error.message);
};


// --- Profiles / Employees ---

export type NewEmployeePayload = {
    email: string;
    first_name: string;
    last_name: string;
    job_title: string;
    department: string;
    role: UserRole;
    employee_code?: string;
    phone?: string;
    avatar_url?: string;
    manager_id?: string;
    office?: string;
    employment_type?: 'FULL_TIME' | 'PART_TIME' | 'CONTRACT' | 'INTERN';
};

export const addEmployee = async (payload: NewEmployeePayload) => {
    // Implement "Invite User" functionality using a secondary, temporary Supabase client.
    // This is crucial because calling `signUp` on the main client would overwrite the current 
    // admin session in localStorage, effectively logging them out.
    // By using a temporary client with `persistSession: false`, we isolate this operation.

    const tempClient = createClient(supabaseUrl, supabaseAnonKey, {
        auth: {
            persistSession: false,
            autoRefreshToken: false,
            detectSessionInUrl: false
        }
    });

    // Generate a temporary password
    const temporaryPassword = Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2);

    const { data, error: inviteError } = await tempClient.auth.signUp({
        email: payload.email,
        password: temporaryPassword,
    });

    if (inviteError || !data.user) {
        if (inviteError?.message.includes('User already registered')) {
            throw new Error('A user with this email already exists.');
        }
        throw new Error(inviteError?.message || 'Failed to invite user.');
    }

    const userId = data.user.id;

    // Use the tempClient (which is now authenticated as the new user) to insert the profile.
    // This satisfies the RLS policy "Users can insert their own profile".
    const { error: profileError } = await tempClient.from('profiles').insert({
        id: userId,
        email: payload.email,
        first_name: payload.first_name,
        last_name: payload.last_name,
        job_title: payload.job_title,
        department: payload.department,
        role: payload.role,
        status: 'ACTIVE',
        date_of_joining: new Date().toISOString(),
        employee_code: payload.employee_code,
        phone: payload.phone,
        avatar_url: payload.avatar_url,
        manager_id: payload.manager_id,
        office: payload.office,
        employment_type: payload.employment_type || 'FULL_TIME',
    });

    if (profileError) {
        console.error('Failed to create profile for new user:', profileError);
        // Optimization: Try to clean up the orphaned auth user?
        // await tempClient.auth.admin.deleteUser(userId); // Requires service role, can't do here.
        throw new Error(profileError.message);
    }

    // Explicit sign out of temp client just to be clean, though it doesn't persist.
    await tempClient.auth.signOut();
};

export const getUserProfile = async (userId: string): Promise<Profile | null> => {
    const maxRetries = 3;
    let attempt = 0;

    while (attempt < maxRetries) {
        try {
            const fetchPromise = supabase
                .from('profiles')
                .select('*')
                .eq('id', userId)
                .single();

            const timeoutPromise = new Promise((_, reject) =>
                setTimeout(() => reject(new Error('Profile fetch timed out')), 10000) // Increased to 10s
            );

            const { data, error } = await Promise.race([fetchPromise, timeoutPromise]) as any;

            if (error) {
                // If it's a "PGRST116" error, it means no rows found (not an ephemeral failure). 
                // In that case, don't retry, just return null.
                if (error.code === 'PGRST116') {
                    console.warn('Profile not found for user:', userId);
                    return null;
                }
                // Don't retry on RLS/Permission errors
                if (error.code === '42501' || error.message?.includes('permission denied')) {
                    console.error('RLS Permission denied when fetching profile:', error);
                    // Returning null triggers the fallback 'create profile' logic in login(),
                    // which might also fail if RLS blocks insert, but it yields a faster error.
                    return null;
                }
                throw new Error(error.message);
            }
            return data;
        } catch (err: any) {
            console.warn(`getUserProfile attempt ${attempt + 1} failed:`, err.message);
            attempt++;
            if (attempt >= maxRetries) {
                console.error('All attempts to fetch profile failed.');
                return null;
            }
            // Wait a bit before retrying (exponential backoffish)
            await new Promise(resolve => setTimeout(resolve, 1000 * attempt));
        }
    }
    return null;
};

export const getAllProfiles = async (): Promise<Profile[]> => {
    const { data, error } = await supabase.from('profiles').select('*');
    if (error) {
        console.error('Error fetching all profiles:', error.message);
        return [];
    }
    return data;
};
export const updateUserProfile = async (userId: string, updates: Partial<Profile>) => {
    // Remove fields that shouldn't be updated directly if they accidentally get passed
    const { id, email, created_at, ...safeUpdates } = updates as any;

    const { error } = await supabase
        .from('profiles')
        .update(safeUpdates)
        .eq('id', userId);

    if (error) {
        console.error('Error updating profile:', error.message);
        throw new Error(error.message);
    }
};

export const deleteEmployee = async (userId: string) => {
    console.log('Starting manual deletion cleanup for user:', userId);

    try {
        // 1. Unassign references (Set NULL)
        // Assets
        await supabase.from('assets').update({ assigned_to: null }).eq('assigned_to', userId);
        await supabase.from('asset_history').update({ employee_id: null }).eq('employee_id', userId);

        // Recruitment: Interviews
        await supabase.from('interviews').update({ interviewer_id: null }).eq('interviewer_id', userId);

        // Profile Manager Self-reference
        await supabase.from('profiles').update({ manager_id: null }).eq('manager_id', userId);

        // Payroll Records (Keep history, anonymize)
        await supabase.from('payroll_records').update({ employee_id: null }).eq('employee_id', userId);

        // 2. Delete related records (Cascade manually)
        // Performance Management
        await supabase.from('performance_goals').delete().eq('owner_id', userId);
        await supabase.from('performance_reviews').delete().eq('employee_id', userId);
        await supabase.from('performance_reviews').delete().eq('reviewer_id', userId);
        await supabase.from('performance_feedback').delete().eq('employee_id', userId);
        await supabase.from('performance_final_scores').delete().eq('employee_id', userId);

        // Time Tracking & Attendance
        await supabase.from('attendance_punches').delete().eq('employee_id', userId);
        await supabase.from('attendance_logs').delete().eq('employee_id', userId);
        await supabase.from('timesheet_entries').delete().eq('employee_id', userId);
        await supabase.from('timesheets').delete().eq('employee_id', userId);

        // Leave Management
        await supabase.from('leave_requests').delete().eq('employee_id', userId);

        // Onboarding
        await supabase.from('onboarding_plans').delete().eq('employee_id', userId);

        // Documents
        await supabase.from('documents').delete().eq('owner_id', userId);

        // General
        await supabase.from('notifications').delete().eq('user_id', userId);
        await supabase.from('tasks').delete().eq('user_id', userId);
        await supabase.from('salary_structures').delete().eq('employee_id', userId);

        console.log('Manual cleanup complete. Proceeding to delete user.');

    } catch (cleanupError) {
        console.error('Manual cleanup encountered an error (continuing to main delete):', cleanupError);
    }

    // 3. Try to delete via secure RPC (deletes from auth.users, which cascades to profiles)
    // This is the preferred method as it cleans up the auth account.
    const { error: rpcError } = await supabase.rpc('delete_user_completely', { target_user_id: userId });

    if (!rpcError) {
        return; // Success
    }

    console.warn('RPC delete_user_completely failed, falling back to profile delete:', rpcError.message, rpcError);

    // 4. Fallback: Delete from profiles directly.
    const { error } = await supabase.from('profiles').delete().eq('id', userId);

    if (error) {
        console.error('Error deleting employee:', error.message, error);
        throw new Error(`Failed to delete employee: ${error.message} (Check console for details)`);
    }
};

// --- Performance Management ---
export const getPerformanceCycles = async (): Promise<PerformanceCycle[]> => {
    const { data, error } = await supabase.from('performance_cycles').select('*').order('created_at', { ascending: false });
    if (error) {
        console.error('Error fetching performance cycles:', error.message);
        return [];
    }
    return data;
};

export const getActivePerformanceCycle = async (): Promise<PerformanceCycle | null> => {
    const { data, error } = await supabase
        .from('performance_cycles')
        .select('*')
        .eq('status', 'ACTIVE')
        .single();

    if (error) {
        if (error.code !== 'PGRST116') console.error('Error fetching active performance cycle:', error.message);
        return null;
    }
    return data;
};


export const addPerformanceCycle = async (cycle: Omit<PerformanceCycle, 'id' | 'created_at' | 'updated_at'>) => {
    const { error } = await supabase.from('performance_cycles').insert([cycle]);
    if (error) throw new Error(error.message);
};

export const updatePerformanceCycle = async (id: string, updates: Partial<PerformanceCycle>) => {
    const { error } = await supabase.from('performance_cycles').update(updates).eq('id', id);
    if (error) throw new Error(error.message);
};

// Goals
export const getGoalsByCycle = async (cycleId: string): Promise<PerformanceGoal[]> => {
    const { data, error } = await supabase
        .from('performance_goals')
        .select(`
            *,
            owner:profiles!performance_goals_owner_id_fkey(first_name, last_name),
            manager:profiles!performance_goals_manager_id_fkey(first_name, last_name)
        `)
        .eq('cycle_id', cycleId);

    if (error) throw new Error(error.message);
    return data.map((g: any) => ({
        ...g,
        owner_name: `${g.owner?.first_name} ${g.owner?.last_name}`,
        manager_name: g.manager ? `${g.manager.first_name} ${g.manager.last_name}` : 'Unassigned'
    }));
};

export const getGoalsByEmployee = async (cycleId: string, employeeId: string): Promise<PerformanceGoal[]> => {
    const { data, error } = await supabase
        .from('performance_goals')
        .select('*')
        .eq('cycle_id', cycleId)
        .eq('owner_id', employeeId);
    if (error) throw new Error(error.message);
    return data;
};

export const createGoal = async (goal: Omit<PerformanceGoal, 'id' | 'created_at' | 'updated_at'>) => {
    const { error } = await supabase.from('performance_goals').insert([goal]);
    if (error) throw new Error(error.message);
};

export const updateGoal = async (id: string, updates: Partial<PerformanceGoal>) => {
    const { error } = await supabase.from('performance_goals').update(updates).eq('id', id);
    if (error) throw new Error(error.message);
};

export const updateGoalProgress = async (id: string, progress: number, status?: string) => {
    const updates: any = { progress };
    if (status) updates.status = status;

    const { error } = await supabase.from('performance_goals').update(updates).eq('id', id);
    if (error) throw new Error(error.message);
};

export const deleteGoal = async (id: string) => {
    const { error } = await supabase.from('performance_goals').delete().eq('id', id);
    if (error) throw new Error(error.message);
};

// Reviews
export const getReviewsByGoal = async (goalId: string): Promise<PerformanceReview[]> => {
    const { data, error } = await supabase
        .from('performance_reviews')
        .select(`*, reviewer:profiles(first_name, last_name)`)
        .eq('goal_id', goalId);

    if (error) throw new Error(error.message);
    return data.map((r: any) => ({
        ...r,
        reviewer_name: `${r.reviewer?.first_name} ${r.reviewer?.last_name}`
    }));
};

export const getReviewsByEmployee = async (cycleId: string, employeeId: string): Promise<PerformanceReview[]> => {
    const { data, error } = await supabase
        .from('performance_reviews')
        .select(`*, reviewer:profiles(first_name, last_name)`)
        .eq('cycle_id', cycleId)
        .eq('employee_id', employeeId);

    if (error) throw new Error(error.message);
    return data.map((r: any) => ({
        ...r,
        reviewer_name: `${r.reviewer?.first_name} ${r.reviewer?.last_name}`
    }));
};

export const createReview = async (review: Omit<PerformanceReview, 'id' | 'created_at'>) => {
    const { error } = await supabase.from('performance_reviews').insert([review]);
    if (error) throw new Error(error.message);
};

export const submitSelfAssessment = async (assessment: Omit<PerformanceReview, 'id' | 'created_at'>) => {
    // Ensure type is SELF
    const payload = { ...assessment, review_type: 'SELF' };
    const { error } = await supabase.from('performance_reviews').insert([payload]);
    if (error) throw new Error(error.message);
};

// Feedback
export const getFeedbackByEmployee = async (employeeId: string): Promise<any[]> => {
    const { data, error } = await supabase
        .from('performance_feedback')
        .select(`*, reviewer:profiles(first_name, last_name, avatar_url)`)
        .eq('employee_id', employeeId)
        .order('created_at', { ascending: false });

    if (error) {
        // If table doesn't exist yet (migration pending), returns error. Handle gracefully?
        if (error.code === '42P01') return [];
        throw new Error(error.message);
    }

    return data.map((f: any) => ({
        ...f,
        reviewer_name: `${f.reviewer?.first_name} ${f.reviewer?.last_name}`,
        reviewer_avatar: f.reviewer?.avatar_url
    }));
};


// Final Scores
export const saveFinalScore = async (score: Omit<PerformanceFinalScore, 'id'>) => {
    const { error } = await supabase.from('performance_final_scores').insert([score]);
    if (error) throw new Error(error.message);
};

export const getFinalScores = async (cycleId: string): Promise<PerformanceFinalScore[]> => {
    const { data, error } = await supabase
        .from('performance_final_scores')
        .select(`*, employee:profiles(first_name, last_name, department)`)
        .eq('cycle_id', cycleId);

    if (error) throw new Error(error.message);
    return data.map((s: any) => ({
        ...s,
        employee_name: `${s.employee?.first_name} ${s.employee?.last_name}`,
        employee_dept: s.employee?.department
    }));
};

// --- Time Tracking & Attendance ---

export const clockInOut = async (employeeId: string, action: 'IN' | 'OUT' | 'BREAK_START' | 'BREAK_END', source: string = 'WEB') => {
    // FIX: Use local date instead of UTC to avoid date shifting for users in different timezones
    const d = new Date();
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    const today = `${year}-${month}-${day}`;

    const now = new Date().toISOString();

    // 1. Get or Create Log for Today
    let { data: log, error: logError } = await supabase
        .from('attendance_logs')
        .select('*')
        .eq('employee_id', employeeId)
        .eq('date', today)
        .single();

    if (!log) {
        if (logError && logError.code !== 'PGRST116') {
            throw new Error(logError.message);
        }
        // Only allow creation on 'IN'
        if (action !== 'IN') {
            // If checking out or taking break without checking in, we technically could error, 
            // but for robustness we might create one. 
            // However, strictly:
            throw new Error("Cannot take action without checking in first.");
        }

        const { data: newLog, error: createError } = await supabase
            .from('attendance_logs')
            .insert([{ employee_id: employeeId, date: today, status: 'PENDING' }])
            .select()
            .single();
        if (createError) throw new Error(createError.message);
        log = newLog;
    }

    // 2. Insert Punch
    const { error: punchError } = await supabase.from('attendance_punches').insert([{
        attendance_log_id: log.id,
        employee_id: employeeId,
        punch_type: action,
        punch_time: now,
        source
    }]);

    if (punchError) throw new Error(punchError.message);

    // 3. Update Log Status
    let newStatus = log.status;
    let updates: any = {};

    if (action === 'IN') {
        // Calculate status based on time
        // Office starts at 9:30 AM. Grace until 9:45 AM.
        // We use local time of the server/DB for consistency, but often business rule is local to office.
        // For simplicity, we assume the 'now' timestamp (UTC) converted to IST or local office time is handled.
        // Ideally, we compare time parts.

        // Extract time from 'now' (which is ISO string). 
        // We'll perform a basic check assuming 'now' is accurate.
        // However, robust "Late" detection usually requires timezone awareness.
        // Here we'll implement a logic helper.

        // For now, we just set status to WORKING, but we ALSO need to set 'late' or 'present'
        // in a separate field or mapped to status for the dashboard.
        // The user asked for "Green badge" etc. 
        // We will update the `status` field in DB to 'PRESENT' or 'LATE' initially, 
        // but since 'WORKING' is the active state, we might need a separate 'arrival_status' column 
        // or just infer it from clock_in time on the frontend.

        // BUT, the prompt says "mark the attendance status.. with a Red pill badge".
        // And "Admin & HR View.. quickly identify late check-ins".
        // So we should probably persist this "Lateness" into the DB for easy querying.

        // Let's modify the DB status to 'LATE' or 'PRESENT' only on completion? 
        // No, usually 'WORKING' is the state *now*. 'LATE' is a property of the arrival.

        // Let's UPDATE the logic to store 'arrival_status' or reuse 'status' if possible.
        // The defined statuses in Typescript are: 'PRESENT' | 'ABSENT' | 'LATE' | ... | 'WORKING'
        // This mix of "State" (WORKING) and "Result" (LATE) is tricky.
        // Let's stick to 'WORKING' as the current operational status, 
        // but determination of "LATE" vs "ON TIME" will be done via the check-in time timestamp 
        // for the UI content, OR we store it in a new column.

        // Given constraints, we will stick to 'WORKING' for the `status` column so the *buttons* work (Clock Out etc).
        // We will add logic in the FRONTEND (Dashboard) and ADMIN VIEW to calculate Late/OnTime based on `clock_in` time.
        // OR we can update `status` to `LATE` in the DB and ensure the frontend treats `LATE` same as `WORKING` for button logic?
        // That might break "Resume" flows.

        // Decision: Keep status as 'WORKING'. 
        // Calculate "Lateness" derived from `clock_in` time for UI display.

        newStatus = 'WORKING';
        updates.clock_in = now;
    } else if (action === 'BREAK_START') {
        newStatus = 'ON_BREAK';
    } else if (action === 'BREAK_END') {
        newStatus = 'WORKING';
    } else if (action === 'OUT') {
        newStatus = 'COMPLETED';
        updates.clock_out = now;

        // Calculate hours
        if (log.clock_in) {
            const start = new Date(log.clock_in).getTime();
            const end = new Date(now).getTime();
            const diffHours = (end - start) / (1000 * 60 * 60);
            updates.total_hours = parseFloat(diffHours.toFixed(2));

            // Auto-Generate / Update Timesheet Entry for Approval
            // Check if entry exists first to avoid duplicates
            const { data: existingTS, error: tsCheckError } = await supabase
                .from('timesheet_entries')
                .select('id')
                .eq('employee_id', employeeId)
                .eq('date', today)
                .maybeSingle();

            if (!tsCheckError) {
                if (existingTS) {
                    await supabase.from('timesheet_entries').update({
                        hours: updates.total_hours,
                        end_time: now,
                        status: 'SUBMITTED' // Re-submit if updated
                    }).eq('id', existingTS.id);
                } else {
                    await supabase.from('timesheet_entries').insert([{
                        employee_id: employeeId,
                        date: today,
                        start_time: log.clock_in,
                        end_time: now,
                        hours: updates.total_hours,
                        status: 'SUBMITTED',
                        description: 'Auto-generated from Attendance'
                    }]);
                }
            }
        }
    }

    updates.status = newStatus;

    const { error: updateError } = await supabase
        .from('attendance_logs')
        .update(updates)
        .eq('id', log.id);

    if (updateError) throw new Error(updateError.message);
};

export const getAttendanceLog = async (employeeId: string, date: string): Promise<any> => {
    const { data, error } = await supabase
        .from('attendance_logs')
        .select(`
            *,
            punches:attendance_punches(*)
        `)
        .eq('employee_id', employeeId)
        .eq('date', date)
        .single();

    if (error && error.code !== 'PGRST116') {
        console.error('Error fetching attendance log:', error.message);
    }
    return data;
};

export const getAttendanceHistory = async (employeeId: string, monthStr: string): Promise<AttendanceLog[]> => {
    // monthStr format YYYY-MM
    const start = `${monthStr}-01`;
    const end = `${monthStr}-31`; // Loose end date
    const { data, error } = await supabase
        .from('attendance_logs')
        .select('*')
        .eq('employee_id', employeeId)
        .gte('date', start)
        .lte('date', end)
        .order('date', { ascending: false });

    if (error) throw new Error(error.message);
    return data;
};

export const getDailyAttendance = async (date: string): Promise<AttendanceLog[]> => {
    const { data, error } = await supabase
        .from('attendance_logs')
        .select(`
            *,
            employee:profiles(first_name, last_name, department, job_title)
        `)
        .eq('date', date)
        .order('clock_in', { ascending: true });

    if (error) {
        console.error('Error fetching daily attendance:', error.message);
        return [];
    }

    // Transform to include flattened employee name for easier consumption if needed, 
    // though frontend can handle nested object.
    return data.map((log: any) => ({
        ...log,
        employee_name: `${log.employee?.first_name} ${log.employee?.last_name}`,
        department: log.employee?.department,
        job_title: log.employee?.job_title
    }));
};

// Timesheet Entries (New Schema)
export const getTimesheetEntries = async (employeeId: string, weekStart: string, weekEnd: string): Promise<TimesheetEntry[]> => {
    const { data, error } = await supabase
        .from('timesheet_entries')
        .select('*')
        .eq('employee_id', employeeId)
        .gte('date', weekStart)
        .lte('date', weekEnd);

    if (error) throw new Error(error.message);
    return data;
};

export const saveTimesheetEntry = async (entry: Omit<TimesheetEntry, 'id'>) => {
    const { error } = await supabase.from('timesheet_entries').insert([entry]);
    if (error) throw new Error(error.message);
};

export const deleteTimesheetEntry = async (id: string) => {
    const { error } = await supabase.from('timesheet_entries').delete().eq('id', id);
    if (error) throw new Error(error.message);
};

// --- Time Tracking Admin (Legacy Compat + New) ---
export const getAllTimesheets = async (): Promise<any[]> => {
    // Fetching approved/submitted entries from the new table to populate admin view
    const { data, error } = await supabase
        .from('timesheet_entries')
        .select(`*, profile:profiles(first_name, last_name)`)
        .in('status', ['SUBMITTED', 'APPROVED', 'REJECTED'])
        .order('date', { ascending: false });

    if (error) return [];

    // Transform to match generic Admin table expectations if needed
    return data.map((t: any) => ({
        ...t,
        employee_name: `${t.profile?.first_name} ${t.profile?.last_name}`,
        period_start: t.date, // Simplifying as individual days for now
        period_end: t.date,
        total_hours: t.hours
    }));
};

export const getTimesheetsByEmployee = async (employeeId: string): Promise<Timesheet[]> => {
    // Deprecated but kept for compatibility
    return [];
};


// Legacy functions removed in favor of granular timesheet_entries
// export const addTimesheet = ...
// export const updateTimesheetStatus = ...

// --- Company News ---
export const getAllNews = async (): Promise<News[]> => {
    const { data, error } = await supabase.from('news').select('*').order('created_at', { ascending: false });
    if (error) {
        console.error('Error fetching all news:', error.message);
        return [];
    }
    return data;
};

export const getPublishedNews = async (): Promise<News[]> => {
    const { data, error } = await supabase.from('news').select('*').eq('status', 'PUBLISHED').order('published_at', { ascending: false });
    if (error) {
        console.error('Error fetching published news:', error.message);
        return [];
    }
    return data;
};

export const addNews = async (newsItem: Omit<News, 'id' | 'created_at'>) => {
    const { error } = await supabase.from('news').insert([newsItem]);
    if (error) throw new Error(error.message);
};

export const updateNews = async (newsId: string, updates: Partial<News>) => {
    const { error } = await supabase.from('news').update(updates).eq('id', newsId);
    if (error) throw new Error(error.message);
};

// --- Leave Requests ---
// --- Leave Requests ---
export const getLeaveTypes = async (): Promise<LeaveType[]> => {
    const { data, error } = await supabase.from('leave_types').select('*').order('name');
    if (error) {
        console.error('Error fetching leave types:', error.message);
        return [];
    }
    return data;
};

export const saveLeaveType = async (leaveType: Partial<LeaveType>) => {
    const { id, ...payload } = leaveType;
    if (id) {
        const { error } = await supabase.from('leave_types').update(payload).eq('id', id);
        if (error) throw new Error(error.message);
    } else {
        const { error } = await supabase.from('leave_types').insert([payload]);
        if (error) throw new Error(error.message);
    }
};

export const deleteLeaveType = async (id: string) => {
    const { error } = await supabase.from('leave_types').delete().eq('id', id);
    if (error) throw new Error(error.message);
}

export const getHolidays = async (): Promise<Holiday[]> => {
    const { data, error } = await supabase.from('holidays').select('*').order('date', { ascending: true });
    if (error) {
        console.error('Error fetching holidays:', error.message);
        return [];
    }
    return data;
};

export const saveHoliday = async (holiday: Partial<Holiday>) => {
    const { id, ...payload } = holiday;
    if (id) {
        const { error } = await supabase.from('holidays').update(payload).eq('id', id);
        if (error) throw new Error(error.message);
    } else {
        const { error } = await supabase.from('holidays').insert([payload]);
        if (error) throw new Error(error.message);
    }
};

export const deleteHoliday = async (id: string) => {
    const { error } = await supabase.from('holidays').delete().eq('id', id);
    if (error) throw new Error(error.message);
};

export const getAllLeaveRequests = async (): Promise<LeaveRequest[]> => {
    const { data, error } = await supabase.from('leave_requests').select(`
        *,
        profiles!leave_requests_employee_id_fkey (first_name, last_name),
        leave_types (name, color)
    `).order('created_at', { ascending: false });

    if (error) {
        console.error('Error fetching leave requests:', error.message);
        return [];
    }

    return data.map((req: any) => ({
        ...req,
        employee_name: req.profiles ? `${req.profiles.first_name || ''} ${req.profiles.last_name || ''}`.trim() : 'Unknown Employee',
        leave_type_name: req.leave_types?.name || 'Unknown Type',
        leave_type_color: req.leave_types?.color || '#9ca3af'
    }));
};

export const getLeaveRequestsByEmployee = async (employeeId: string): Promise<LeaveRequest[]> => {
    const { data, error } = await supabase
        .from('leave_requests')
        .select(`
            *,
            profiles!leave_requests_employee_id_fkey (first_name, last_name),
            leave_types (name, color)
        `)
        .eq('employee_id', employeeId)
        .order('start_date', { ascending: false });

    if (error) {
        console.error('Error fetching leave requests for employee:', error.message);
        return [];
    }

    return data.map((req: any) => ({
        ...req,
        employee_name: req.profiles ? `${req.profiles.first_name || ''} ${req.profiles.last_name || ''}`.trim() : 'Unknown Employee',
        leave_type_name: req.leave_types?.name || 'Unknown Type',
        leave_type_color: req.leave_types?.color || '#9ca3af'
    }));
};

export const addLeaveRequest = async (request: Omit<LeaveRequest, 'id' | 'created_at' | 'employee_name' | 'leave_type_name' | 'leave_type_color'>) => {
    const { code: _unused, ...payload } = request as any; // remove any extra fields if passed
    const { error } = await supabase.from('leave_requests').insert([payload]);
    if (error) throw new Error(error.message);
};

export const updateLeaveRequestStatus = async (id: string, status: LeaveRequest['status'], rejectionReason?: string, approverId?: string) => {
    const updates: any = { status };
    if (rejectionReason) updates.rejection_reason = rejectionReason;
    if (approverId) updates.approver_id = approverId;

    const { error } = await supabase
        .from('leave_requests')
        .update(updates)
        .eq('id', id);
    if (error) throw new Error(error.message);
};

export const uploadLeaveAttachment = async (file: File): Promise<string> => {
    try {
        const fileExt = file.name.split('.').pop();
        const fileName = `leave_${Math.random().toString(36).substring(2)}_${Date.now()}.${fileExt}`;
        const filePath = `${fileName}`;

        const { error: uploadError } = await supabase.storage
            .from('documents') // Reusing documents bucket for now
            .upload(filePath, file);

        if (uploadError) throw uploadError;

        const { data } = supabase.storage.from('documents').getPublicUrl(filePath);
        return data.publicUrl;
    } catch (error: any) {
        throw new Error(error.message || 'Attachment upload failed');
    }
};

export const uploadAvatar = async (file: File): Promise<string> => {
    try {
        const fileExt = file.name.split('.').pop();
        const fileName = `avatar_${Math.random().toString(36).substring(2)}_${Date.now()}.${fileExt}`;
        const filePath = `avatars/${fileName}`;

        const { error: uploadError } = await supabase.storage
            .from('documents') // Reusing documents bucket as 'documents' seems to be the main public one
            .upload(filePath, file);

        if (uploadError) throw uploadError;

        const { data } = supabase.storage.from('documents').getPublicUrl(filePath);
        return data.publicUrl;
    } catch (error: any) {
        console.error("Avatar upload failed:", error);
        throw new Error(error.message || 'Avatar upload failed');
    }
};

// --- Organization Settings ---
export const getOrganizationSettings = async (): Promise<OrganizationSettings | null> => {
    const { data, error } = await supabase.from('organization_settings').select('*').single();
    if (error) {
        if (error.code !== 'PGRST116') console.error('Error fetching org settings:', error.message);
        return null;
    }
    return data;
};

export const updateOrganizationSettings = async (settings: OrganizationSettings) => {
    const { id, ...updates } = settings; // Don't allow updating ID if present

    // Check if exists
    const existing = await getOrganizationSettings();

    if (existing) {
        const { error } = await supabase.from('organization_settings').update(updates).eq('id', existing.id);
        if (error) throw new Error(error.message);
    } else {
        const { error } = await supabase.from('organization_settings').insert([updates]);
        if (error) throw new Error(error.message);
    }
};


// --- Notifications ---
export const addNotification = async (notification: Omit<Notification, 'id' | 'timestamp' | 'read'>) => {
    const payload = {
        user_id: notification.user_id,
        type: notification.type,
        title: notification.title,
        message: notification.message,
        is_read: false,
    };
    const { error } = await supabase.from('notifications').insert([payload]);
    if (error) {
        console.error("Failed to add notification", error);
        throw new Error(error.message);
    }
};


// --- Tasks ---
export const getAllTasks = async (): Promise<Task[]> => {
    const { data, error } = await supabase.from('tasks').select('*');
    if (error) {
        console.error('Error fetching tasks:', error.message);
        return [];
    }
    return data;
}

export const getTasksByEmployee = async (employeeId: string): Promise<Task[]> => {
    const { data, error } = await supabase
        .from('tasks')
        .select('*')
        .eq('user_id', employeeId)
        .order('created_at', { ascending: false });

    if (error) {
        console.error('Error fetching tasks for employee:', error.message);
        return [];
    }
    return data;
};

export const addTask = async (task: Omit<Task, 'id' | 'created_at'>): Promise<void> => {
    const { error } = await supabase.from('tasks').insert([task]);
    if (error) throw new Error(error.message);
};

export const updateTaskStatus = async (taskId: string, status: Task['status']): Promise<void> => {
    const { error } = await supabase.from('tasks').update({ status }).eq('id', taskId);
    if (error) throw new Error(error.message);
};

export const updateTask = async (taskId: string, updates: { description?: string, priority?: Task['priority'] }): Promise<void> => {
    const { error } = await supabase.from('tasks').update(updates).eq('id', taskId);
    if (error) throw new Error(error.message);
};

// --- Assets (Moved to Asset Management section below) ---

// --- Onboarding ---

export const getOnboardingPlansWithProgress = async (): Promise<OnboardingPlan[]> => {
    const { data: plans, error: plansError } = await supabase
        .from('onboarding_plans')
        .select(`
            *,
            profiles (first_name, last_name, job_title)
        `);

    if (plansError) {
        console.error('Error fetching onboarding plans:', plansError);
        return [];
    }
    if (!plans) return [];

    const { data: tasks, error: tasksError } = await supabase
        .from('onboarding_tasks')
        .select('*');

    if (tasksError) {
        console.error('Error fetching onboarding tasks:', tasksError);
        // Return plans without tasks if tasks fail
        return plans.map((p: any) => ({
            ...p,
            employee_name: `${p.profiles.first_name || ''} ${p.profiles.last_name || ''}`.trim(),
            employee_role: p.profiles.job_title,
            progress: 0,
            tasks: [],
        }));
    }

    return plans.map((p: any) => {
        const planTasks = tasks.filter(t => t.plan_id === p.id);
        const completedTasks = planTasks.filter(t => t.is_completed).length;
        const progress = planTasks.length > 0 ? Math.round((completedTasks / planTasks.length) * 100) : 0;
        return {
            ...p,
            employee_name: `${p.profiles.first_name || ''} ${p.profiles.last_name || ''}`.trim(),
            employee_role: p.profiles.job_title,
            progress,
            tasks: planTasks,
        };
    });
};













// --- DOCUMENT MANAGEMENT ---

export const getDocumentsByOwner = async (ownerId: string): Promise<Document[]> => {
    const { data, error } = await supabase
        .from('documents')
        .select('*')
        .eq('owner_id', ownerId)
        .order('created_at', { ascending: false });
    if (error) {
        console.error('Error fetching employee documents:', error.message);
        return [];
    }
    return data;
};



export const deleteDocument = async (documentId: string) => {
    // Note: This only deletes the record. Deleting the file from storage is separate logic calling storage.remove()
    // For now we just delete the record as per typical requirement, or we needs to get file path to delete from storage.
    const { error } = await supabase.from('documents').delete().eq('id', documentId);
    if (error) throw new Error(error.message);
};

export const createOnboardingPlan = async (
    plan: Omit<OnboardingPlan, 'id' | 'created_at' | 'status'>,
    tasks: Omit<OnboardingTask, 'id' | 'plan_id'>[]
) => {
    const { data, error } = await supabase
        .from('onboarding_plans')
        .insert({
            employee_id: plan.employee_id,
            start_date: plan.start_date,
            status: 'Not Started',
        })
        .select()
        .single();

    if (error || !data) {
        throw new Error(error?.message || 'Failed to create onboarding plan.');
    }

    const planId = data.id;
    const tasksToInsert = tasks.map(task => ({
        ...task,
        plan_id: planId
    }));

    const { error: tasksError } = await supabase.from('onboarding_tasks').insert(tasksToInsert);

    if (tasksError) {
        // Rollback? Supabase doesn't have client-side transactions.
        // For now, log error. A more robust solution would use a DB function.
        console.error('Plan created, but failed to insert tasks:', tasksError);
        throw new Error(tasksError.message);
    }
};

export const updateOnboardingTaskStatus = async (taskId: string, is_completed: boolean) => {
    const { error } = await supabase
        .from('onboarding_tasks')
        .update({ is_completed })
        .eq('id', taskId);

    if (error) {
        console.error('Error updating task status:', error);
        throw new Error(error.message);
    }
};

// --- RECRUITMENT SERVICES ---

export const getJobOpenings = async () => {
    const { data, error } = await supabase
        .from('job_openings')
        .select('*')
        .order('posted_date', { ascending: false });
    if (error) throw new Error(error.message);
    return data as JobOpening[];
};

export const createJobOpening = async (job: Partial<JobOpening>) => {
    const { data, error } = await supabase.from('job_openings').insert(job).select().single();
    if (error) throw new Error(error.message);
    return data as JobOpening;
};

export const updateJobOpening = async (id: string, updates: Partial<JobOpening>) => {
    const { data, error } = await supabase.from('job_openings').update(updates).eq('id', id).select().single();
    if (error) throw new Error(error.message);
    return data as JobOpening;
};

export const getCandidates = async (jobId?: string) => {
    let query = supabase.from('candidates').select('*, job_openings(title)');
    if (jobId) {
        query = query.eq('job_id', jobId);
    }
    const { data, error } = await query.order('applied_at', { ascending: false });
    if (error) throw new Error(error.message);
    return data as Candidate[];
};

export const createCandidate = async (candidate: Partial<Candidate>) => {
    const { data, error } = await supabase.from('candidates').insert(candidate).select().single();
    if (error) throw new Error(error.message);
    return data as Candidate;
};

export const updateCandidateStage = async (id: string, stage: Candidate['stage']) => {
    const { data, error } = await supabase.from('candidates').update({ stage }).eq('id', id).select().single();
    if (error) throw new Error(error.message);
    return data as Candidate;
};

// --- DOCUMENT SERVICES ---

export const getDocuments = async () => {
    const { data, error } = await supabase
        .from('documents')
        .select('*')
        .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return data as Document[];
};

export const uploadDocumentRecord = async (doc: Partial<Document>) => {
    const { data, error } = await supabase.from('documents').insert(doc).select().single();
    if (error) throw new Error(error.message);
    return data as Document;
};

// --- SURVEY SERVICES ---

export const getActiveSurveys = async () => {
    const { data, error } = await supabase.from('surveys').select('*').eq('is_active', true);
    if (error) throw new Error(error.message);
    return data as Survey[];
};

export const submitSurveyResponse = async (response: Partial<SurveyResponse>) => {
    const { data, error } = await supabase.from('survey_responses').insert(response).select().single();
    if (error) throw new Error(error.message);
    return data as SurveyResponse;
};


export const uploadDocumentFile = async (file: File): Promise<string> => {
    try {
        const fileExt = file.name.split('.').pop();
        const fileName = `${Math.random().toString(36).substring(2)}_${Date.now()}.${fileExt}`;
        const filePath = `${fileName}`;

        const { error: uploadError } = await supabase.storage
            .from('documents')
            .upload(filePath, file);

        if (uploadError) {
            console.error('Error uploading document:', uploadError);
            throw uploadError;
        }

        const { data } = supabase.storage.from('documents').getPublicUrl(filePath);
        return data.publicUrl;
    } catch (error: any) {
        console.error('Exception in uploadDocumentFile:', error);
        if (error.message && error.message.includes('Bucket not found')) {
            throw new Error("System Error: The 'documents' storage bucket is missing.");
        }
        throw new Error(error.message || 'Document upload failed');
    }
};

export const deleteJobOpening = async (id: string): Promise<void> => {
    const { error } = await supabase.from('job_openings').delete().eq('id', id);
    if (error) throw new Error(error.message);
};

export const deleteCandidate = async (id: string): Promise<void> => {
    const { error } = await supabase.from('candidates').delete().eq('id', id);
    if (error) throw new Error(error.message);
};

export const uploadResume = async (file: File): Promise<string> => {
    try {
        const fileExt = file.name.split('.').pop();
        const fileName = `resume_${Math.random().toString(36).substring(2)}_${Date.now()}.${fileExt}`;
        const filePath = `${fileName}`;

        const { error: uploadError } = await supabase.storage
            .from('documents')
            .upload(filePath, file);

        if (uploadError) throw uploadError;

        const { data } = supabase.storage.from('documents').getPublicUrl(filePath);
        return data.publicUrl;
    } catch (error: any) {
        throw new Error(error.message || 'Resume upload failed');
    }
}

export const getInterviews = async (): Promise<Interview[]> => {
    const { data: complexData, error: complexError } = await supabase.from('interviews').select(`
        *,
        candidates (
            first_name, 
            last_name,
            job_openings (title)
        ),
        profiles (first_name, last_name)
    `).order('scheduled_at', { ascending: true });


    if (complexError) {
        console.error('Error fetching interviews:', complexError.message);
        return [];
    }

    return complexData.map((i: any) => ({
        ...i,
        candidate_name: `${i.candidates?.first_name} ${i.candidates?.last_name}`,
        job_title: i.candidates?.job_openings?.title,
        interviewer_name: i.profiles ? `${i.profiles.first_name} ${i.profiles.last_name}` : 'Unassigned'
    }));
};

export const saveInterview = async (interview: Partial<Interview>): Promise<void> => {
    if (interview.id) {
        const { error } = await supabase.from('interviews').update(interview).eq('id', interview.id);
        if (error) throw new Error(error.message);
    } else {
        // Remove 'id' from insert payload if it's undefined/null/empty so DB generates it
        const { id, ...dataToInsert } = interview;
        const { error } = await supabase.from('interviews').insert([dataToInsert]);
        if (error) throw new Error(error.message);
    }
};

export const deleteInterview = async (id: string): Promise<void> => {
    const { error } = await supabase.from('interviews').delete().eq('id', id);
    if (error) throw new Error(error.message);
};

export const saveCandidate = async (candidate: Partial<Candidate>): Promise<void> => {
    // Remove joined fields and read-only fields that might cause errors
    const { job_openings, created_at, ...cleanCandidate } = candidate as any;

    // Explicitly set updated_at
    const payload = { ...cleanCandidate, updated_at: new Date().toISOString() };

    if (candidate.id) {
        const { error } = await supabase.from('candidates').update(payload).eq('id', candidate.id);
        if (error) throw new Error(error.message);
    } else {
        // For insert, we don't need update logic, but updated_at is fine.
        // We might want to remove 'id' if it's empty/undefined so DB generates it, 
        // but if it's not present in object it's fine.
        const { error } = await supabase.from('candidates').insert([payload]);
        if (error) throw new Error(error.message);
    }
};

export const getCurrentUserId = async (): Promise<string> => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error("Not authenticated");
    return user.id;
};

export const getCandidateHistory = async (candidateId: string): Promise<CandidateHistory[]> => {
    const { data, error } = await supabase
        .from('candidate_history')
        .select('*, profiles(first_name, last_name)')
        .eq('candidate_id', candidateId)
        .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return data as CandidateHistory[];
};

export const logCandidateHistory = async (history: Partial<CandidateHistory>) => {
    const { error } = await supabase.from('candidate_history').insert([history]);
    if (error) console.error("Failed to log history:", error);
};

export const getCandidateOffers = async (candidateId: string): Promise<Offer[]> => {
    const { data, error } = await supabase.from('offers').select('*').eq('candidate_id', candidateId).order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return data as Offer[];
};

export const saveOffer = async (offer: Partial<Offer>) => {
    if (offer.id) {
        const { error } = await supabase.from('offers').update(offer).eq('id', offer.id);
        if (error) throw new Error(error.message);
    } else {
        const { error } = await supabase.from('offers').insert([offer]);
        if (error) throw new Error(error.message);
    }
};

// --- Asset Management ---

export const getAllAssets = async (): Promise<Asset[]> => {
    // Fetch assets sorted by created_at
    const { data: assets, error: assetError } = await supabase
        .from('assets')
        .select('*')
        .eq('is_deleted', false) // Filter out soft-deleted assets
        .order('created_at', { ascending: false });

    if (assetError) {
        console.error('Error fetching assets:', assetError);
        return [];
    }

    // Fetch active assignments (where return_date is NULL)
    const { data: assignments, error: assignError } = await supabase
        .from('asset_assignments')
        .select('*, employee:profiles(first_name, last_name, employee_code)')
        .is('return_date', null);

    if (assignError) {
        console.error('Error fetching active assignments:', assignError);
        return assets || [];
    }

    // Map assignments to assets
    return (assets || []).map(asset => {
        const assignment = assignments?.find(a => a.asset_id === asset.id);
        const employeeName = assignment?.employee ? `${assignment.employee.first_name} ${assignment.employee.last_name}` : undefined;

        return {
            ...asset,
            active_assignment: assignment ? {
                ...assignment,
                employee_name: employeeName,
                employee_code: assignment.employee?.employee_code
            } : undefined,
            assignee_name: employeeName
        };
    });
};

export const getAsset = async (id: string): Promise<Asset | null> => {
    const { data: asset, error } = await supabase.from('assets').select('*').eq('id', id).single();
    if (error) return null;

    const { data: assignment } = await supabase
        .from('asset_assignments')
        .select('*, employee:profiles(first_name, last_name)')
        .eq('asset_id', id)
        .is('return_date', null)
        .single();

    if (assignment) {
        const employeeName = assignment.employee ? `${assignment.employee.first_name} ${assignment.employee.last_name}` : undefined;
        (asset as Asset).active_assignment = {
            ...assignment,
            employee_name: employeeName
        };
        (asset as Asset).assignee_name = employeeName;
    }
    return asset;
};

export const createAsset = async (asset: Partial<Asset>): Promise<void> => {
    // Remove UI fields
    const { active_assignment, ...payload } = asset as any;
    const { error } = await supabase.from('assets').insert([payload]);
    if (error) throw new Error(error.message);
};

export const updateAsset = async (id: string, updates: Partial<Asset>): Promise<void> => {
    const { active_assignment, ...payload } = updates as any;
    const { error } = await supabase.from('assets').update(payload).eq('id', id);
    if (error) throw new Error(error.message);
};

export const deleteAsset = async (id: string): Promise<void> => {
    // Soft delete
    const { error } = await supabase.from('assets').update({ is_deleted: true }).eq('id', id);
    if (error) throw new Error(error.message);
};

export const assignAsset = async (assetId: string, employeeId: string, assignDate: string, condition: string, notes: string): Promise<void> => {
    const { error } = await supabase.rpc('assign_asset', {
        p_asset_id: assetId,
        p_employee_id: employeeId,
        p_assign_date: assignDate,
        p_condition: condition,
        p_notes: notes
    });
    if (error) throw new Error(error.message);
};

export const returnAsset = async (assetId: string, returnDate: string, condition: string, notes: string, status: AssetStatus): Promise<void> => {
    const { error } = await supabase.rpc('return_asset', {
        p_asset_id: assetId,
        p_return_date: returnDate,
        p_condition_return: condition,
        p_notes: notes,
        p_new_status: status
    });
    if (error) throw new Error(error.message);
};

export const getAssetHistory = async (assetId: string): Promise<AssetAssignment[]> => {
    const { data, error } = await supabase
        .from('asset_assignments')
        .select('*, employee:profiles(first_name, last_name)')
        .eq('asset_id', assetId)
        .order('created_at', { ascending: false });

    if (error) throw new Error(error.message);

    return data.map((a: any) => ({
        ...a,
        employee_name: a.employee ? `${a.employee.first_name} ${a.employee.last_name}` : 'Unknown'
    }));
};

export const getEmployeeAssets = async (employeeId: string): Promise<Asset[]> => {
    const { data: assignments, error } = await supabase
        .from('asset_assignments')
        .select('*, asset:assets(*)')
        .eq('employee_id', employeeId)
        .is('return_date', null);

    if (error) throw new Error(error.message);

    return assignments.map((a: any) => ({
        ...a.asset,
        active_assignment: a,
        assignee_name: 'You'
    }));
};


// --- Onboarding Service Functions ---



export const getOnboardingTemplates = async (): Promise<OnboardingTemplate[]> => {
    // Also fetch task count
    const { data, error } = await supabase
        .from('onboarding_templates')
        .select('*, onboarding_template_tasks(count)')
        .order('created_at', { ascending: false });

    if (error) throw new Error(error.message);

    return data.map((t: any) => ({
        ...t,
        task_count: t.onboarding_template_tasks?.[0]?.count || 0
    }));
};

export const getOnboardingTemplate = async (id: string): Promise<OnboardingTemplate> => {
    const { data, error } = await supabase.from('onboarding_templates').select('*').eq('id', id).single();
    if (error) throw new Error(error.message);
    return data;
};

export const getTemplateTasks = async (templateId: string): Promise<OnboardingTemplateTask[]> => {
    const { data, error } = await supabase
        .from('onboarding_template_tasks')
        .select('*')
        .eq('template_id', templateId)
        .order('order_index', { ascending: true });
    if (error) throw new Error(error.message);
    return data;
};

export const saveOnboardingTemplate = async (template: Partial<OnboardingTemplate>, tasks: Partial<OnboardingTemplateTask>[]): Promise<void> => {
    let templateId = template.id;

    if (templateId) {
        // Update existing
        const { error } = await supabase.from('onboarding_templates').update(template).eq('id', templateId);
        if (error) throw new Error(error.message);
    } else {
        // Create new
        const { data, error } = await supabase.from('onboarding_templates').insert([template]).select().single();
        if (error) throw new Error(error.message);
        templateId = data.id;
    }

    if (!templateId) throw new Error("Template ID missing after save.");

    // Handle Tasks - Simplest strategy: Delete all old tasks for this template and re-insert (if editing)
    if (tasks.length > 0) {
        // If updating, delete existing tasks first to handle reordering/removals
        if (template.id) {
            const { error: delError } = await supabase.from('onboarding_template_tasks').delete().eq('template_id', templateId);
            if (delError) console.error("Error clearing old tasks", delError);
        }

        const tasksToInsert = tasks.map((t, index) => {
            const { id, created_at, updated_at, ...taskData } = t as any; // Remove system fields to look cleanly for insert
            return {
                ...taskData,
                template_id: templateId,
                order_index: index
            };
        });

        const { error: taskError } = await supabase.from('onboarding_template_tasks').insert(tasksToInsert);
        if (taskError) throw new Error(taskError.message);
    }
};

export const deleteOnboardingTemplate = async (id: string) => {
    const { error } = await supabase.from('onboarding_templates').delete().eq('id', id);
    if (error) throw new Error(error.message);
};

// --- Onboarding Execution ---

export const startOnboardingForEmployee = async (employeeId: string, templateId: string): Promise<void> => {
    // 1. Fetch Template Tasks
    const templateTasks = await getTemplateTasks(templateId);
    if (!templateTasks || templateTasks.length === 0) throw new Error("Selected template has no tasks.");

    // 2. Create Plan
    const { data: plan, error: planError } = await supabase
        .from('onboarding_plans')
        .insert([{
            employee_id: employeeId,
            template_id: templateId,
            status: 'IN_PROGRESS',
            start_date: new Date().toISOString()
        }])
        .select()
        .single();

    if (planError) throw new Error(planError.message);

    // 3. Create Employee Tasks based on Template

    // Fetch Employee to get Manager ID
    const { data: employee } = await supabase.from('profiles').select('manager_id').eq('id', employeeId).single();

    const tasksToInsert = templateTasks.map(t => {
        let assignedTo = null;
        if (t.assigned_role === 'Employee') assignedTo = employeeId;
        if (t.assigned_role === 'Manager') assignedTo = employee?.manager_id;

        const dueDate = new Date();
        dueDate.setDate(dueDate.getDate() + (t.due_days || 0));

        return {
            plan_id: plan.id,
            employee_id: employeeId,
            task_name: t.task_name,
            description: t.description,
            assigned_role: t.assigned_role,
            assigned_to: assignedTo,
            due_date: dueDate.toISOString(),
            status: 'PENDING'
        };
    });

    const { error: tasksError } = await supabase.from('onboarding_tasks').insert(tasksToInsert);
    if (tasksError) throw new Error("Plan created but failed to generate tasks: " + tasksError.message);
};

export const getOnboardingPlanForEmployee = async (employeeId: string): Promise<OnboardingPlan | null> => {
    const { data, error } = await supabase
        .from('onboarding_plans')
        .select('*, onboarding_templates(name)')
        .eq('employee_id', employeeId)
        .eq('status', 'IN_PROGRESS') // Only fetch active plan?
        .maybeSingle();

    if (error) return null;
    return data ? { ...data, template_name: data.onboarding_templates?.name } : null;
};

// Note: getTasksByEmployee already exists in this file (or should), so avoiding duplicate.

export const getOnboardingTasksForPlan = async (planId: string): Promise<OnboardingTask[]> => {
    const { data, error } = await supabase
        .from('onboarding_tasks')
        .select('*, profiles:assigned_to(first_name, last_name)') // Join assigned user details
        .eq('plan_id', planId)
        .order('due_date', { ascending: true });

    if (error) throw new Error(error.message);

    return data.map((t: any) => ({
        ...t,
        assigned_to_name: t.profiles ? `${t.profiles.first_name} ${t.profiles.last_name}` : 'Unassigned'
    }));
};

export const updateOnboardingTask = async (taskId: string, updates: Partial<OnboardingTask>): Promise<void> => {
    const { error } = await supabase.from('onboarding_tasks').update(updates).eq('id', taskId);
    if (error) throw new Error(error.message);
};

// Admin View: All Plans
export const getAllOnboardingPlans = async (): Promise<OnboardingPlan[]> => {
    const { data, error } = await supabase
        .from('onboarding_plans')
        .select(`
            *,
            profiles!employee_id(first_name, last_name, department),
            onboarding_templates(name)
        `)
        .order('created_at', { ascending: false });

    if (error) throw new Error(error.message);

    return data.map((p: any) => ({
        ...p,
        employee_name: `${p.profiles?.first_name} ${p.profiles?.last_name}`,
        department: p.profiles?.department,
        template_name: p.onboarding_templates?.name
    }));
};

export const getOnboardingStats = async () => {
    // 1. Active Plans
    const { count: activeCount, error: activeError } = await supabase
        .from('onboarding_plans')
        .select('*', { count: 'exact', head: true })
        .in('status', ['IN_PROGRESS', 'PENDING']);

    if (activeError) throw new Error(activeError.message);

    // 2. Completed Plans
    const { count: completedCount, error: completedError } = await supabase
        .from('onboarding_plans')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'COMPLETED');

    if (completedError) throw new Error(completedError.message);

    // 3. Overdue Tasks
    const today = new Date().toISOString().split('T')[0];
    const { count: overdueCount, error: overdueError } = await supabase
        .from('onboarding_tasks')
        .select('*', { count: 'exact', head: true })
        .lt('due_date', today)
        .neq('status', 'COMPLETED');

    if (overdueError) throw new Error(overdueError.message);

    // 4. Templates
    const { count: templateCount, error: templateError } = await supabase
        .from('onboarding_templates')
        .select('*', { count: 'exact', head: true });

    if (templateError) throw new Error(templateError.message);

    return {
        active: activeCount || 0,
        completed: completedCount || 0,
        overdue: overdueCount || 0,
        templates: templateCount || 0
    };
};

export const getRecentOnboardingActivity = async (): Promise<any[]> => {
    // Fetch recent plans as "Started" events
    const { data: plans, error } = await supabase
        .from('onboarding_plans')
        .select(`
            id, created_at,
            employee:profiles!employee_id(first_name, last_name),
            template:onboarding_templates(name)
        `)
        .order('created_at', { ascending: false })
        .limit(5);

    if (error) {
        console.error("Error fetching onboarding activity:", error);
        return [];
    }

    return plans.map((p: any) => ({
        id: p.id,
        type: 'PLAN_STARTED',
        message: `Onboarding initiated for ${p.employee?.first_name} ${p.employee?.last_name}`,
        timestamp: p.created_at,
        details: p.template?.name
    }));
};

export const getOnboardingStatsByDepartment = async (): Promise<any[]> => {
    const { data, error } = await supabase
        .from('onboarding_plans')
        .select(`
            status,
            employee:profiles!employee_id(department)
        `);

    if (error) {
        console.error("Error fetching stats by dept:", error);
        return [];
    }

    // Process client-side to group by department
    const deptMap: Record<string, number> = {};
    data.forEach((item: any) => {
        const dept = item.employee?.department || 'Unassigned';
        deptMap[dept] = (deptMap[dept] || 0) + 1;
    });

    return Object.entries(deptMap).map(([name, count]) => ({ name, value: count }));
};

// --- Notifications ---





export const markNotificationRead = async (id: string) => {
    const { error } = await supabase.from('notifications').update({ is_read: true }).eq('id', id);
    if (error) throw new Error(error.message);
};

export const markAllNotificationsRead = async (userId: string) => {
    const { error } = await supabase.from('notifications').update({ is_read: true }).eq('user_id', userId);
    if (error) throw new Error(error.message);
};




// --- Payroll Services ---

export const getSalaryStructure = async (employeeId: string): Promise<SalaryStructure | null> => {
    const { data, error } = await supabase
        .from('salary_structures')
        .select('*')
        .eq('employee_id', employeeId)
        .maybeSingle();

    if (error) {
        if (error.code === '42P01') return null; // Table missing
        console.error("Error fetching salary structure:", error.message);
        return null;
    }
    return data as SalaryStructure;
};

export const saveSalaryStructure = async (structure: Partial<SalaryStructure>): Promise<SalaryStructure> => {
    if (!structure.employee_id) throw new Error("Employee ID required");

    const existing = await getSalaryStructure(structure.employee_id);

    let result;
    if (existing) {
        const { data, error } = await supabase
            .from('salary_structures')
            .update(structure)
            .eq('id', existing.id)
            .select()
            .single();
        if (error) throw new Error(error.message);
        result = data;
    } else {
        const { data, error } = await supabase
            .from('salary_structures')
            .insert([structure])
            .select()
            .single();
        if (error) throw new Error(error.message);
        result = data;
    }
    return result as SalaryStructure;
};

export const getMonthlyAttendanceStats = async (employeeId: string, month: string, year: number) => {
    const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    const monthIndex = months.findIndex(m => m.toLowerCase() === month.toLowerCase());
    if (monthIndex === -1) throw new Error("Invalid month");

    const startDate = new Date(year, monthIndex, 1);
    const endDate = new Date(year, monthIndex + 1, 0);
    const startStr = startDate.toISOString().split('T')[0];
    const endStr = endDate.toISOString().split('T')[0];

    const { data, error } = await supabase
        .from('attendance_logs')
        .select('status, date')
        .eq('employee_id', employeeId)
        .gte('date', startStr)
        .lte('date', endStr);

    if (error) {
        console.error("Attendance fetch error", error);
        return { totalDays: endDate.getDate(), presentDays: 0, leaveDays: 0, lopDays: 0 };
    }

    const totalDaysInMonth = endDate.getDate();
    // Count logic
    const present = data.filter((d: any) => ['PRESENT', 'LATE', 'EARLY_EXIT', 'WORKING', 'COMPLETED'].includes(d.status)).length;
    const onLeave = data.filter((d: any) => d.status === 'ON_LEAVE' || d.status === 'ABSENT').length;

    // Late Calculation (After 9:45 AM)
    const lateDays = data.filter((d: any) => {
        if (!d.clock_in) return false;
        const time = new Date(d.clock_in);
        const minutes = time.getHours() * 60 + time.getMinutes();
        // 9:45 AM = 585 minutes
        return minutes > 585;
    }).length;

    return {
        totalDays: totalDaysInMonth,
        presentDays: present,
        leaveDays: onLeave,
        lateDays,
        lopDays: 0
    };
};

export const createPayrollRecord = async (
    record: Partial<PayrollRecord>,
    earnings: Partial<PayrollItem>[],
    deductions: Partial<PayrollItem>[]
): Promise<string> => {
    const { data: payData, error: payError } = await supabase
        .from('payroll_records')
        .insert([record])
        .select()
        .single();

    if (payError) throw new Error(payError.message);
    const payrollId = payData.id;

    if (earnings.length > 0) {
        const earningsPayload = earnings.map(e => ({ ...e, payroll_id: payrollId })); // DB defaults type if separate tables used, or handle explicitly
        // Logic: if using separate tables 'payroll_earnings', we don't need 'type'. 
        // My definition used separate tables.
        const { error: earnError } = await supabase.from('payroll_earnings').insert(earningsPayload);
        if (earnError) throw new Error("Earnings error: " + earnError.message);
    }

    if (deductions.length > 0) {
        const deductionsPayload = deductions.map(d => ({ ...d, payroll_id: payrollId }));
        const { error: dedError } = await supabase.from('payroll_deductions').insert(deductionsPayload);
        if (dedError) throw new Error("Deductions error: " + dedError.message);
    }

    return payrollId;
};

export const getPayrollHistory = async (filters: { employeeId?: string, month?: string, year?: number, status?: string }) => {
    let query = supabase.from('payroll_records').select(`
        *,
        employee:profiles!employee_id(first_name, last_name, employee_code, department, job_title),
        payslip_documents(file_url)
    `).order('created_at', { ascending: false });

    if (filters.employeeId) query = query.eq('employee_id', filters.employeeId);
    if (filters.month) query = query.eq('pay_period_month', filters.month);
    if (filters.year) query = query.eq('pay_period_year', filters.year);
    if (filters.status) query = query.eq('status', filters.status);

    const { data, error } = await query;
    if (error) {
        console.error("History fetch error", error);
        return [];
    }

    return data.map((r: any) => ({
        ...r,
        employee_name: `${r.employee?.first_name} ${r.employee?.last_name}`,
        employee_code: r.employee?.employee_code,
        designation: r.employee?.job_title,
        department: r.employee?.department,
        file_url: r.payslip_documents?.[0]?.file_url
    })) as PayrollRecord[];
};

export const getPayrollDetails = async (id: string) => {
    const { data: record, error: recError } = await supabase
        .from('payroll_records')
        .select(`*, employee:profiles!employee_id(*)`)
        .eq('id', id)
        .single();

    if (recError) throw new Error(recError.message);

    const { data: earnings } = await supabase.from('payroll_earnings').select('*').eq('payroll_id', id);
    const { data: deductions } = await supabase.from('payroll_deductions').select('*').eq('payroll_id', id);

    return {
        record: {
            ...record,
            employee_name: `${record.employee?.first_name} ${record.employee?.last_name}`,
            designation: record.employee?.job_title,
            department: record.employee?.department,
            bank_name: record.employee?.bank_name,
            account_number: record.employee?.account_number,
            pan_number: record.employee?.pan_number
        } as PayrollRecord,
        earnings: earnings as PayrollItem[],
        deductions: deductions as PayrollItem[]
    };
};

export const savePayslipDocument = async (payrollId: string, file: File) => {
    const fileExt = file.name.split('.').pop();
    const fileName = `payslip_${payrollId}_${Date.now()}.${fileExt}`;
    const filePath = `${fileName}`;

    let bucket = 'payslips';
    const { error: uploadError } = await supabase.storage.from(bucket).upload(filePath, file);

    if (uploadError) {
        // Fallback or error
        console.warn("Payslip bucket upload failed, trying documents", uploadError);
        bucket = 'documents';
        const { error: fallback } = await supabase.storage.from(bucket).upload(filePath, file);
        if (fallback) throw fallback;
    }

    const { data: { publicUrl } } = supabase.storage.from(bucket).getPublicUrl(filePath);

    await supabase.from('payslip_documents').insert([{
        payroll_id: payrollId,
        file_url: publicUrl
    }]);

    return publicUrl;
};

// --- Notifications ---

export const getNotifications = async (userId: string): Promise<Notification[]> => {
    // Check if table exists (handled by schema script, but good for safety)
    const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(50);

    if (error) {
        // If table doesn't exist, return empty to avoid UI crash
        if (error.code === '42P01') return [];
        console.error("Fetch notifications error", error);
        return [];
    }

    return data.map((n: any) => ({
        id: n.id,
        user_id: n.user_id,
        type: n.type,
        title: n.title,
        message: n.message,
        timestamp: new Date(n.created_at).toLocaleString(),
        read: n.is_read
    }));
};

export const markNotificationAsRead = async (id: string) => {
    await supabase.from('notifications').update({ is_read: true }).eq('id', id);
};

export const createNotification = async (userId: string, title: string, message: string, type: 'info' | 'approved' | 'submitted' | 'warning' | 'error' = 'info') => {
    await supabase.from('notifications').insert([{
        user_id: userId,
        title,
        message,
        type,
        is_read: false
    }]);
};

