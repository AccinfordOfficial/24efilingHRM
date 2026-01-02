import { User as SupabaseUser } from '@supabase/supabase-js';

export type User = SupabaseUser;

export type ViewType =
    // Admin & HR
    'Dashboard' |
    'Employee Management' |
    'Recruitment' |
    'Performance Management' |
    'Time Tracking' |
    'Agenda / Onboarding' |
    'Company News' |
    'Documents Center' |
    'Asset Management' |
    'Payment Management' |
    'Reports' |
    'Settings' |

    'Surveys' |
    'Notifications' |
    'Leave Management' |

    // Employee & Manager
    'My Dashboard' |
    'My Profile' |
    'My Performance' |
    'My Timesheets' |
    'My Tasks / Agenda' |
    'Employee Company News' |
    'My Documents' |
    'My Assets' |
    'My Leave Requests';

export type ModalType = 'employeeLogin' | 'adminLogin' | 'adminRegister';

export type UserRole = 'Admin' | 'HR Admin' | 'Manager' | 'Employee';

export interface Profile {
    id: string; // uuid, matches auth.users.id
    email: string;
    role: UserRole;
    first_name: string;
    last_name: string;
    employee_code?: string;
    phone?: string;
    avatar_url?: string;
    job_title?: string;
    department?: string; // Changed from department_id to match UI form
    office?: string;
    manager_id?: string;
    date_of_joining?: string;
    employment_type?: 'FULL_TIME' | 'PART_TIME' | 'CONTRACT' | 'INTERN';
    status: 'ACTIVE' | 'ON_LEAVE' | 'TERMINATED';

    // Personal
    date_of_birth?: string;
    gender?: string;
    current_address?: string;
    permanent_address?: string;
    emergency_contact_name?: string;
    emergency_contact_phone?: string;
    emergency_contact_relation?: string;

    // Financial
    bank_name?: string;
    account_number?: string;
    ifsc_code?: string;
    pan_number?: string;
    tax_regime?: string;

    // Settings
    notification_preferences?: import('./legacyTypes').NotificationPreferences;

    created_at: string;
    updated_at?: string;
}

export interface Department {
    id: string;
    name: string;
    description?: string;
    head_employee_id?: string;
}

export interface PerformanceCycle {
    id: string;
    name: string;
    description?: string;
    start_date: string;
    end_date: string;
    status: 'PLANNED' | 'ACTIVE' | 'CLOSED' | 'ARCHIVED';
    goal_type: 'OKR' | 'KPI';
    score_scale: string;
    visibility: 'ALL' | 'DEPT' | 'SELECTED';
    created_by: string;
    created_at: string;
    updated_at: string;
}

export interface PerformanceGoal {
    id: string;
    cycle_id: string;
    title: string;
    description?: string;
    owner_id: string;
    manager_id: string;
    weight: number;
    target_value?: string;
    start_date?: string;
    end_date?: string;
    status: 'NOT_STARTED' | 'IN_PROGRESS' | 'UNDER_REVIEW' | 'COMPLETED';
    visibility: 'TEAM' | 'PRIVATE' | 'HR';
    goal_type: 'Objective' | 'KR' | 'KPI';
    created_by: string;
    created_at: string;
    updated_at: string;

    // Joined
    owner_name?: string;
    manager_name?: string;
    progress?: number; // Calculated or manual
}

export interface PerformanceReview {
    id: string;
    goal_id?: string; // Optional for general reviews
    reviewer_id: string;
    review_type: 'SELF' | 'MANAGER' | 'HR_CALIBRATION';
    rating: number;
    comments?: string;
    evidence_url?: string;
    created_at: string;

    // Joined
    // Joined
    reviewer_name?: string;

    // Enhanced for general reviews
    cycle_id?: string;
    employee_id?: string;
    strengths?: string;
    improvements?: string;
    status?: 'DRAFT' | 'SUBMITTED';
}

export interface PerformanceFeedback {
    id: string;
    employee_id: string;
    reviewer_id: string;
    cycle_id?: string;
    message: string;
    category: 'General' | 'Praise' | 'Improvement';
    created_at: string;

    // Joined
    reviewer_name?: string;
    reviewer_avatar?: string;
}

export interface PerformanceFinalScore {
    id: string;
    cycle_id: string;
    employee_id: string;
    total_score: number;
    rating_label?: string;
    final_comments?: string;
    finalized_by?: string;
    finalized_at?: string;

    // Joined
    employee_name?: string;
    employee_dept?: string;
}

export interface Timesheet {
    id: string;
    employee_id: string;
    period_start: string;
    period_end: string;
    status: 'DRAFT' | 'SUBMITTED' | 'APPROVED' | 'REJECTED';
    submitted_at?: string;
    approved_at?: string;
    approved_by?: string;
    rejection_reason?: string;
    // Joined data
    employee_name?: string;
    total_hours?: number;
}

export interface TimesheetEntry {
    id: string;
    timesheet_id: string;
    work_date: string;
    project_name: string;
    task_description: string;
    hours: number;
}

export interface News {
    id: string;
    title: string;
    content: string;
    category?: string;
    status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
    published_at?: string;
    author_id: string;
    created_at: string;
}

// Recruitment / ATS
export interface JobOpening {
    id: string;
    title: string;
    department: string;
    location: string;
    type: 'Full-time' | 'Part-time' | 'Contract' | 'Internship';
    description: string;
    requirements: string;
    status: 'Open' | 'Closed' | 'Draft';
    posted_date: string;
}

export interface Candidate {
    id: string;
    job_id: string;
    first_name: string;
    last_name: string;
    email: string;
    phone?: string;
    resume_url?: string;
    cover_letter?: string;
    source?: string;
    stage: 'Applied' | 'Screening' | 'Interview' | 'Offer' | 'Hired' | 'Rejected';
    rating?: number;
    notes?: string;
    tags?: string[];
    assigned_to?: string; // ID of recruiter
    expected_salary?: number;
    available_from?: string; // Date string
    created_at: string;
    updated_at?: string;
    // Joins
    job_openings?: { title: string };
}

export interface CandidateHistory {
    id: string;
    candidate_id: string;
    changed_by: string;
    change_type: string;
    from_value?: string;
    to_value?: string;
    comment?: string;
    created_at: string;
    // Joins
    profiles?: { first_name: string; last_name: string };
}

export interface Offer {
    id: string;
    candidate_id: string;
    created_by: string;
    position_title: string;
    salary: number;
    joining_date: string;
    probation_period?: string;
    status: 'Draft' | 'Sent' | 'Accepted' | 'Rejected';
    offer_letter_url?: string;
    notes?: string;
    created_at: string;
}

export interface Interview {
    id: string;
    candidate_id: string;
    interviewer_id?: string;
    scheduled_at: string;
    duration_minutes: number;
    interview_date: string;
    mode: 'Remote' | 'In-person' | 'Phone';
    meeting_link?: string;
    notes?: string;
    score?: number;
    status: 'Scheduled' | 'Completed' | 'Cancelled';
    created_at?: string;

    // Joined
    candidate_name?: string;
    interviewer_name?: string;
    job_title?: string;
}

// --- Asset Management ---

export type AssetStatus = 'in_stock' | 'assigned' | 'damaged' | 'lost';

export interface Asset {
    id: string;
    name: string;
    category: string;
    serial_no: string;
    purchase_date?: string;
    status: AssetStatus;
    description?: string;
    is_deleted?: boolean;
    created_at?: string;
    updated_at?: string;

    // Joined Fields (for UI convenience)
    active_assignment?: AssetAssignment;
    assignee_name?: string;
}

export interface AssetAssignment {
    id: string;
    asset_id: string;
    employee_id: string;
    assign_date: string;
    return_date?: string;
    condition_assign?: string;
    condition_return?: string;
    notes?: string;
    created_at?: string;

    // Joined
    asset?: Asset;
    employee?: Profile;
    employee_name?: string; // Convenience
}

// Documents
export interface Document {
    id: string;
    title: string;
    category: string;
    file_url: string;
    uploaded_by: string;
    owner_id?: string; // The employee this document belongs to
    access_level: 'Public' | 'Admin' | 'Private';
    created_at: string;
}

// Surveys
export interface Survey {
    id: string;
    title: string;
    description: string;
    is_active: boolean;
    created_by: string;
    created_at: string;
}

export interface SurveyResponse {
    id: string;
    survey_id: string;
    employee_id: string;
    answers: Record<string, any>; // Flexible JSON
    submitted_at: string;
}

export interface LeaveType {
    id: string;
    name: string;
    code: string;
    days_allowed: number;
    description?: string;
    color?: string;
    is_active: boolean;
}

export interface Holiday {
    id: string;
    name: string;
    date: string;
    description?: string;
    is_recurring: boolean;
}

export interface LeaveRequest {
    id: string;
    employee_id: string;
    leave_type_id?: string;
    type: string; // Required by DB constraint
    start_date: string;
    end_date: string;
    days: number;
    reason?: string;
    status: 'Pending' | 'Approved' | 'Rejected';
    attachment_url?: string;
    approver_id?: string;
    rejection_reason?: string;
    created_at: string;

    // Joined fields
    employee_name?: string;
    leave_type_name?: string;
    leave_type_color?: string;
}

// --- Time Tracking Types ---

export interface AttendanceLog {
    id: string;
    employee_id: string;
    date: string;
    clock_in: string | null;
    clock_out: string | null;
    total_hours: number;
    status: 'PRESENT' | 'ABSENT' | 'LATE' | 'EARLY_EXIT' | 'ON_LEAVE' | 'PENDING' | 'WORKING' | 'ON_BREAK' | 'COMPLETED';
    source: 'WEB' | 'MOBILE' | 'MANUAL';
    is_correction: boolean;
    correction_reason?: string;
    corrected_by?: string;

    // Joined
    punches?: AttendancePunch[];
}

export interface AttendancePunch {
    id: string;
    attendance_log_id: string;
    employee_id: string;
    punch_type: 'IN' | 'OUT' | 'BREAK_START' | 'BREAK_END';
    punch_time: string; // ISO timestamp
    source: string;
}

export interface TimesheetEntry {
    id: string;
    employee_id: string;
    date: string;
    project_id?: string;
    task_id?: string;
    start_time?: string;
    end_time?: string;
    hours: number;
    billable: boolean;
    description: string;
    status: 'DRAFT' | 'SUBMITTED' | 'APPROVED' | 'REJECTED';
    approver_id?: string;
    rejection_reason?: string;
}

// --- Onboarding Types ---

export interface OnboardingTemplate {
    id: string;
    name: string;
    description: string;
    applicable_departments: string[];
    created_by?: string;
    created_at: string;
    updated_at: string;
    // Joined
    task_count?: number;
}

export interface OnboardingTemplateTask {
    id: string;
    template_id: string;
    task_name: string;
    description: string;
    assigned_role: 'HR' | 'Manager' | 'IT' | 'Employee' | string;
    due_days: number;
    require_evidence: boolean;
    order_index: number;
}

export interface OnboardingPlan {
    id: string;
    employee_id: string;
    template_id?: string;
    status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
    start_date: string;
    completed_at?: string;
    created_at: string;

    // Joined
    employee_name?: string;
    department?: string;
    template_name?: string;
    progress?: number; // Calculated %
}

export interface OnboardingTask {
    id: string;
    plan_id: string;
    employee_id: string;
    task_name: string;
    description?: string;
    assigned_to?: string; // User ID
    assigned_role?: string;
    due_date: string;
    status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'OVERDUE' | 'SKIPPED';
    evidence_url?: string;
    comments?: string;
    created_at: string;

    // Joined
    assigned_to_name?: string;
}

export interface OnboardingActivity {
    id: string;
    task_id: string;
    performed_by: string;
    action: string;
    details?: any;
    created_at: string;
}

export interface OrganizationSettings {
    id: string;
    company_name: string;
    company_logo?: string;
    contact_email?: string;
    contact_phone?: string;
    address?: string;
    website?: string;
    tax_id?: string;
    default_currency?: string;
    default_timezone?: string;
    updated_at?: string;
}

// --- Payroll Types ---

export interface SalaryStructure {
    id: string;
    employee_id: string;
    basic_salary: number;
    hra: number;
    special_allowance: number;
    conveyance: number;
    other_allowances: number;
    pf_employee: number;
    pf_employer: number;
    esi_employee: number;
    esi_employer: number;
    professional_tax: number;
    tds: number;
    created_at?: string;
    updated_at?: string;
}

export interface PayrollRecord {
    id: string;
    employee_id: string;
    pay_period_month: string;
    pay_period_year: number;

    // Attendance
    total_working_days: number;
    present_days: number;
    leave_days: number;
    lop_days: number;

    // Financials
    gross_salary: number;
    total_deductions: number;
    net_salary: number;
    net_salary_words?: string;

    status: 'GENERATED' | 'PAID' | 'PENDING';
    payment_date?: string;
    transaction_ref?: string;
    remarks?: string;

    generated_by?: string;
    created_at: string;

    // Joined
    employee_name?: string;
    employee_code?: string;
    designation?: string;
    department?: string;
    file_url?: string;
}

export interface PayrollItem {
    id: string;
    payroll_id: string;
    name: string;
    amount: number;
    type: 'EARNING' | 'DEDUCTION';
}

export interface PayslipDocument {
    id: string;
    payroll_id: string;
    file_url: string;
    created_at: string;
}

export type {
    Task,
    Notification,
    HRMStats,
    NotificationPreferences,
    Employee,
} from './legacyTypes';