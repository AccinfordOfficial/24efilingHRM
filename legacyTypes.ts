// This file contains legacy or simplified types kept for compatibility during migration.

export interface NotificationPreferences {
    tasks: { email: boolean; in_app: boolean };
    leave_requests: { email: boolean; in_app: boolean };
    company_news: { email: boolean; in_app: boolean };
    performance_reviews: { email: boolean; in_app: boolean };
}

export interface Employee {
    id: string;
    employee_number: string;
    first_name: string;
    last_name: string;
    email: string;
    phone?: string;
    avatar_url?: string;
    job_title: string;
    department: string;
    hire_date: string;
    status: 'Active' | 'On Leave' | 'Terminated';
    manager: string;
    location: string;
    role: 'Admin' | 'HR Admin' | 'Manager' | 'Employee';
    employment_type?: string;
    created_at: string;
    notification_preferences?: NotificationPreferences | { new_task_email?: boolean, leave_request_update_email?: boolean }; // Support legacy format

    // Extended fields
    date_of_birth?: string;
    gender?: string;
    current_address?: string;
    permanent_address?: string;
    emergency_contact_name?: string;
    emergency_contact_phone?: string;
    emergency_contact_relation?: string;
    bank_name?: string;
    account_number?: string;
    ifsc_code?: string;
    pan_number?: string;
    tax_regime?: string;
}

export interface HRMStats {
    hours_this_week: string;
    tasks_completed: number;
    pending_tasks: number;
    attendance_rate: number;
}

export interface Notification {
    id: string;
    user_id: string;
    type: 'approved' | 'submitted' | 'info';
    title: string;
    message: string;
    timestamp: string;
    read: boolean;
}

export interface Task {
    id: string;
    user_id: string;
    description: string;
    duration: string;
    priority: 'high' | 'medium' | 'low';
    status: 'pending' | 'completed';
    created_at?: string;
}

export interface Holiday {
    id: string;
    name: string;
    date: string;
}

export interface LeaveRequest {
    id: string;
    employee_id: string;
    employee_name: string;
    type: 'Casual' | 'Sick' | 'Vacation';
    start_date: string;
    end_date: string;
    days: number;
    status: 'Approved' | 'Pending' | 'Rejected';
    created_at: string;
}

export interface HiringCandidate {
    id: string;
    name: string;
    position: string;
    stage: 'Applied' | 'Screening' | 'Interview' | 'Offer' | 'Hired';
    avatar: string;
    created_at: string;
}

export interface Document {
    id: string;
    name: string;
    type: 'Policy' | 'Contract' | 'Form' | 'Other';
    size: string;
    last_modified: string;
    storage_path: string;
}

export interface Asset {
    id: string;
    name: string;
    category: 'Laptop' | 'Monitor' | 'Keyboard' | 'Mouse' | 'Other';
    serial_number: string;
    assigned_to: string; // employee id
    assignment_date: string;
}

export interface Survey {
    id: string;
    title: string;
    status: 'Active' | 'Closed';
    participants: number;
    response_rate: number;
    completion_date: string;
}

// Onboarding definitions removed in favor of types.ts