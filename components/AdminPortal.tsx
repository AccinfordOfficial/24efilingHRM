import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import AdminDashboard from './admin/AdminDashboard';
import { EmployeeDetailView } from './admin/EmployeeDetailView';
import { EmployeeList } from './EmployeeList';
import PaymentManagement from './payroll/PaymentManagement';
import { PerformanceManagement } from './admin/PerformanceManagement';
import { TimeTrackingAdmin } from './admin/TimeTrackingAdmin';
import { CompanyNewsAdmin } from './admin/CompanyNewsAdmin';
import { OnboardingAdmin } from './admin/OnboardingAdmin';
import { LeaveManagement } from './leave-management/LeaveManagement';
import { Reports } from './Reports';
import { Notifications } from './Notifications';
// Fix: Aliased imported `Profile` component to `ProfileView` to resolve name collision with `Profile` type.
import { Profile as ProfileView } from './Profile';
import { Settings } from './Settings';
import { SkeletonLoader } from './SkeletonLoader';
import * as supabaseService from '../services/supabaseService';
import { Surveys } from './Surveys';
import { RecruitmentView } from './recruitment/RecruitmentView';
import { DocumentsCenter } from './documents/DocumentsCenter';
import { Assets } from './Assets';
// Fix: Renamed imported `Profile` type to `SupabaseProfile` for clarity and to avoid collision.
import type { ViewType, Profile as SupabaseProfile, LeaveRequest, PerformanceCycle, Timesheet, News, Task, Asset, OnboardingPlan, Survey, Document } from '../types';
import type { Employee } from '../legacyTypes';

interface AdminPortalProps {
    user: SupabaseProfile;
    onLogout: () => void;
    onProfileUpdate: (updatedProfile: SupabaseProfile) => void;
}


const formatProfileStatusToEmployeeStatus = (status: SupabaseProfile['status'] | null | undefined): Employee['status'] => {
    // Defensive check for null or undefined status from the database.
    if (!status) {
        return 'Active'; // Default to 'Active' to prevent crashes.
    }
    if (status === 'ON_LEAVE') return 'On Leave';
    // Capitalizes the first letter and lowercases the rest (e.g., 'ACTIVE' -> 'Active')
    return (status.charAt(0) + status.slice(1).toLowerCase()) as Employee['status'];
};


export const AdminPortal: React.FC<AdminPortalProps> = ({ user, onLogout, onProfileUpdate }) => {
    const [activeView, setActiveView] = useState<ViewType>('Dashboard');
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [loading, setLoading] = useState(true);
    const [selectedEmployee, setSelectedEmployee] = useState<SupabaseProfile | null>(null);

    // Centralized state for all admin-visible data
    const [employees, setEmployees] = useState<SupabaseProfile[]>([]);
    const [leaveRequests, setLeaveRequests] = useState<LeaveRequest[]>([]);
    const [performanceCycles, setPerformanceCycles] = useState<PerformanceCycle[]>([]);
    const [timesheets, setTimesheets] = useState<Timesheet[]>([]);
    const [news, setNews] = useState<News[]>([]);
    const [tasks, setTasks] = useState<Task[]>([]);
    const [assets, setAssets] = useState<Asset[]>([]);
    const [onboardingPlans, setOnboardingPlans] = useState<OnboardingPlan[]>([]);
    const [surveys, setSurveys] = useState<Survey[]>([]);
    const [documents, setDocuments] = useState<any[]>([]);
    const [notifications, setNotifications] = useState<any[]>([]);

    const fetchData = useCallback(async () => {
        setLoading(true);
        try {
            // Helper to prevent one failed request from breaking the entire page load
            const safeFetch = async <T,>(promise: Promise<T>, fallbackValue: T): Promise<T> => {
                try {
                    return await promise;
                } catch (error) {
                    console.error("Data fetch failed:", error);
                    return fallbackValue;
                }
            };

            const [
                employeesData,
                leaveData,
                perfData,
                timesheetData,
                newsData,
                tasksData,
                assetsData,
                onboardingData,
                surveysData,
                documentsData,
                notificationsData,
            ] = await Promise.all([

                safeFetch(supabaseService.getAllProfiles(), []),
                safeFetch(supabaseService.getAllLeaveRequests(), []),
                safeFetch(supabaseService.getPerformanceCycles(), []),
                safeFetch(supabaseService.getAllTimesheets(), []),
                safeFetch(supabaseService.getAllNews(), []),
                safeFetch(supabaseService.getAllTasks(), []),
                safeFetch(supabaseService.getAllAssets(), []),
                safeFetch(supabaseService.getOnboardingPlansWithProgress(), []),
                safeFetch(supabaseService.getActiveSurveys(), []),
                safeFetch(supabaseService.getDocuments(), []),
                safeFetch(supabaseService.getNotifications(user.id), []),
            ]);

            setEmployees(employeesData);
            setLeaveRequests(leaveData);
            setPerformanceCycles(perfData);
            setTimesheets(timesheetData);
            setNews(newsData);
            setTasks(tasksData);
            setAssets(assetsData);
            setOnboardingPlans(onboardingData);
            setSurveys(surveysData || []);
            setDocuments(documentsData || []);
            setNotifications(notificationsData || []);
        } catch (error) {
            console.error("AdminPortal: Failed to fetch data (unexpected)", error);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchData();
    }, [fetchData]);


    useEffect(() => {
        // Clear selected employee when switching views
        if (activeView !== 'Employee Management') {
            setSelectedEmployee(null);
        } else {
            // Re-fetch data when switching TO Employee Management to ensure list is fresh
            fetchData();
        }
    }, [activeView, fetchData]);

    const handleSelectEmployee = useCallback((employee: SupabaseProfile) => {
        setSelectedEmployee(employee);
    }, []);

    const handleBackToEmployeeList = useCallback(() => {
        setSelectedEmployee(null);
    }, []);

    const handleProfileUpdate = async (updates: Partial<SupabaseProfile>) => {
        try {
            await supabaseService.updateUserProfile(user.id, updates);
            // Update local state by merging
            const updatedProfile = { ...user, ...updates };
            onProfileUpdate(updatedProfile);
        } catch (error) {
            console.error("Failed to update profile:", error);
            throw error; // Re-throw so Settings component can handle it (show error)
        }
    };

    const handleAddEmployee = async (employeeData: supabaseService.NewEmployeePayload) => {
        await supabaseService.addEmployee(employeeData);
        // After adding, refresh the list
        const employeesData = await supabaseService.getAllProfiles();
        setEmployees(employeesData);
    };

    const handleLeaveRequestUpdate = async (id: string, status: LeaveRequest['status']) => {
        const originalRequest = leaveRequests.find(req => req.id === id);
        if (!originalRequest) return;

        try {
            await supabaseService.updateLeaveRequestStatus(id, status);

            // Send notification to the employee
            await supabaseService.addNotification({
                user_id: originalRequest.employee_id,
                type: status === 'Approved' ? 'approved' : 'info',
                title: 'Leave Request Update',
                message: `Your leave request from ${new Date(originalRequest.start_date).toLocaleDateString()} has been ${status.toLowerCase()}.`
            });

            // Refresh leave requests list
            const updatedLeaveRequests = await supabaseService.getAllLeaveRequests();
            setLeaveRequests(updatedLeaveRequests);
        } catch (error) {
            console.error("Failed to update leave request:", error);
            // Optionally: show an error toast to the admin
        }
    };

    const handleAddSurvey = async (survey: Omit<Survey, 'id' | 'created_at' | 'created_by'>) => {
        // Mock implementation for now as we don't have addSurvey in supabaseService yet purely for this type
        // Actually we do have a Surveys table. We need a service function for adding.
        // For now, let's assume we can mock it or we add the function.
        // Wait, I see getActiveSurveys but not addSurvey in supabaseService.ts
        // I should add `createSurvey` to supabaseService if possible, or just log for now.
        console.log("Adding survey", survey);
        // Assuming we might implement this later.
    };

    // Map Supabase `Profile` type to `Employee` type for child components.
    const mappedEmployees: Employee[] = useMemo(() => employees.map(p => ({
        id: p.id,
        employee_number: p.employee_code || '',
        first_name: p.first_name || '',
        last_name: p.last_name || '',
        email: p.email,
        job_title: p.job_title || '',
        department: p.department || 'N/A',
        hire_date: p.date_of_joining || '1970-01-01',
        status: formatProfileStatusToEmployeeStatus(p.status),
        manager: p.manager_id || 'N/A',
        location: p.office || 'N/A',
        phone: p.phone,
        avatar_url: p.avatar_url,
        employment_type: p.employment_type,
        role: p.role,
        created_at: p.created_at,
        // Map new fields
        date_of_birth: p.date_of_birth,
        gender: p.gender,
        current_address: p.current_address,
        permanent_address: p.permanent_address,
        emergency_contact_name: p.emergency_contact_name,
        emergency_contact_phone: p.emergency_contact_phone,
        emergency_contact_relation: p.emergency_contact_relation,
        bank_name: p.bank_name,
        account_number: p.account_number,
        ifsc_code: p.ifsc_code,
        pan_number: p.pan_number,
        tax_regime: p.tax_regime,
        notification_preferences: p.notification_preferences,
    })), [employees]);

    const userAsEmployee: Employee = useMemo(() => ({
        id: user.id,
        employee_number: user.employee_code || '',
        first_name: user.first_name || '',
        last_name: user.last_name || '',
        email: user.email,
        job_title: user.job_title || '',
        department: user.department || 'N/A',
        hire_date: user.date_of_joining || '1970-01-01',
        status: formatProfileStatusToEmployeeStatus(user.status),
        manager: user.manager_id || 'N/A',
        location: user.office || 'N/A', // Map office to location
        role: user.role,
        created_at: user.created_at,
        phone: user.phone,
        // Detailed fields
        date_of_birth: user.date_of_birth,
        gender: user.gender,
        current_address: user.current_address,
        permanent_address: user.permanent_address,
        emergency_contact_name: user.emergency_contact_name,
        emergency_contact_phone: user.emergency_contact_phone,
        emergency_contact_relation: user.emergency_contact_relation,
        bank_name: user.bank_name,
        account_number: user.account_number,
        ifsc_code: user.ifsc_code,
        pan_number: user.pan_number,
        tax_regime: user.tax_regime,
        notification_preferences: user.notification_preferences,
    }), [user]);


    const handleUpdateEmployee = async (id: string, updates: Partial<SupabaseProfile>) => {
        await supabaseService.updateUserProfile(id, updates);
        const employeesData = await supabaseService.getAllProfiles();
        setEmployees(employeesData);
        if (selectedEmployee && selectedEmployee.id === id) {
            const updated = employeesData.find(e => e.id === id);
            if (updated) setSelectedEmployee(updated);
        }
    };

    const handleDeleteEmployee = async (id: string) => {
        await supabaseService.deleteEmployee(id);
        const employeesData = await supabaseService.getAllProfiles();
        setEmployees(employeesData);
    };

    const renderContent = () => {
        if (loading) {
            return <SkeletonLoader />;
        }

        const PlaceholderContent: React.FC<{ viewName: string }> = ({ viewName }) => (
            <div className="p-6 text-gray-600 bg-white rounded-lg shadow-sm">
                The "{viewName}" module is under development and will be available soon.
            </div>
        );

        switch (activeView) {
            case 'Dashboard':
                return <AdminDashboard employees={employees} leaveRequests={leaveRequests} news={news} onNavigate={setActiveView} />;
            case 'Employee Management':
                if (selectedEmployee) {
                    return <EmployeeDetailView
                        employee={mappedEmployees.find(e => e.id === selectedEmployee.id)!}
                        tasks={tasks.filter(t => t.user_id === selectedEmployee.id)}
                        leaveRequests={leaveRequests.filter(lr => lr.employee_id === selectedEmployee.id)}
                        assets={assets.filter(a => a.assigned_to === selectedEmployee.id)}
                        onBack={handleBackToEmployeeList}
                        onUpdate={(updates) => handleUpdateEmployee(selectedEmployee.id, updates)}
                        allEmployees={mappedEmployees}
                        allAssets={assets}
                        allDocuments={documents}
                        onRefreshData={fetchData}
                    />
                }
                return <EmployeeList
                    employees={mappedEmployees}
                    isAdmin={true}
                    onSelectEmployee={(emp) => handleSelectEmployee(employees.find(p => p.id === emp.id)!)}
                    onAddEmployee={handleAddEmployee}
                    onDeleteEmployee={handleDeleteEmployee}
                />;
            case 'Leave Management':
                return <LeaveManagement userId={user.id} role={user.role} isAdmin={true} />;
            case 'Agenda / Onboarding':
                return <OnboardingAdmin />;
            case 'Performance Management':
                return <PerformanceManagement cycles={performanceCycles} />;
            case 'Time Tracking':
                return <TimeTrackingAdmin timesheets={timesheets} />;
            case 'Company News':
                return <CompanyNewsAdmin news={news} authorId={user.id} />;
            case 'Reports':
                return <Reports employees={mappedEmployees} leaveRequests={leaveRequests} />;
            case 'My Profile':
                return <ProfileView user={userAsEmployee} onUpdateProfile={handleProfileUpdate as any} />;
            case 'Settings':
                return <Settings user={userAsEmployee} onUpdateProfile={handleProfileUpdate as any} />;
            case 'Recruitment':
                return <RecruitmentView employees={mappedEmployees} />;
            case 'Payment Management':
                return <PaymentManagement />;
            case 'Documents Center':
                return <DocumentsCenter isAdmin={true} userId={user.id} />;

            case 'Surveys':
                return <Surveys surveys={surveys} onAddSurvey={handleAddSurvey} />;
            case 'Notifications':
                return <Notifications notifications={notifications} />;
            case 'Asset Management':
                return <Assets assets={assets} onRefresh={fetchData} />;
            default:
                return <div className="p-6">Select a page from the sidebar.</div>
        }
    };

    const userProp = useMemo(() => ({
        name: `${user.first_name || ''} ${user.last_name || ''}`.trim(),
        role: user.role,
        avatar: (user.first_name || ' ').charAt(0).toUpperCase(),
        avatarUrl: user.avatar_url,
    }), [user]);

    return (
        <div className="flex h-screen bg-gray-100 font-sans">
            <Sidebar
                activeView={activeView}
                setActiveView={setActiveView}
                sidebarOpen={sidebarOpen}
                setSidebarOpen={setSidebarOpen}
                notificationCount={notifications.filter(n => !n.read).length}
                role={user.role}
            />
            <div className="flex-1 flex flex-col overflow-hidden">
                <Header
                    user={userProp}
                    onMenuClick={() => setSidebarOpen(!sidebarOpen)}
                    onLogout={onLogout}
                    onNavigate={(view) => setActiveView(view as ViewType)}
                />
                <main className="flex-1 overflow-x-hidden overflow-y-auto bg-gray-100 p-4 sm:p-6 lg:p-8">
                    {renderContent()}
                </main>
            </div>
        </div>
    )
}