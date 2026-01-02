import React, { useState, useEffect, useCallback } from 'react';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { Dashboard } from './Dashboard';
// Fix: Aliased imported `Profile` component to `ProfileView` to resolve name collision.
import { Profile as ProfileView } from './Profile';
import { Settings } from './Settings';
import { MyPerformance } from './employee/MyPerformance';
import { MyTimesheet } from './employee/MyTimesheet';
import { News } from './employee/News';
import { TasksAndOnboarding } from './TasksAndOnboarding';
import { SkeletonLoader } from './SkeletonLoader';
import { LeaveManagement } from './leave-management/LeaveManagement';
import { DocumentsCenter } from './documents/DocumentsCenter';
import { MyAssets } from './employee/MyAssets';
import { TimeTrackingView } from './time-tracking/TimeTrackingView';
import { Notifications } from './Notifications';
import * as supabaseService from '../services/supabaseService';
import PayslipHistory from './payroll/PayslipHistory';
// Fix: Renamed imported `Profile` type to `SupabaseProfile` for clarity and to resolve name collision.
import type { ViewType, Profile as SupabaseProfile, Task, LeaveRequest, Notification, Holiday, Document, Survey, HRMStats, News as NewsType, Timesheet, Employee, OnboardingPlan } from '../types';

interface EmployeePortalProps {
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

export const EmployeePortal: React.FC<EmployeePortalProps> = ({ user, onLogout, onProfileUpdate }) => {
    const [activeView, setActiveView] = useState<ViewType>('My Dashboard');
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [loading, setLoading] = useState(true);

    const [tasks, setTasks] = useState<Task[]>([]);
    const [leaveRequests, setLeaveRequests] = useState<LeaveRequest[]>([]);
    const [notifications, setNotifications] = useState<Notification[]>([]);
    const [holidays, setHolidays] = useState<Holiday[]>([]);
    const [news, setNews] = useState<NewsType[]>([]);
    const [timesheets, setTimesheets] = useState<Timesheet[]>([]);
    const [onboardingPlan, setOnboardingPlan] = useState<OnboardingPlan | null>(null);

    const [stats, setStats] = useState<HRMStats>({ hours_this_week: '0', tasks_completed: 0, pending_tasks: 0, attendance_rate: 98 });
    const [attendanceStatus, setAttendanceStatus] = useState<'WORKING' | 'ON_BREAK' | 'COMPLETED' | 'PENDING'>('PENDING'); // Default to PENDING
    const [checkInTime, setCheckInTime] = useState<string | null>(null);

    const fetchData = useCallback(async () => {
        setLoading(true);
        try {
            const today = new Date().toISOString().split('T')[0];

            const [
                newsData,
                timesheetData,
                tasksData,
                onboardingData,
                leaveRequestsData,
                notificationsData,
                attendanceLog,
                holidaysData
            ] = await Promise.all([
                supabaseService.getPublishedNews(),
                supabaseService.getTimesheetsByEmployee(user.id),
                supabaseService.getTasksByEmployee(user.id),
                supabaseService.getOnboardingPlanForEmployee(user.id),
                supabaseService.getLeaveRequestsByEmployee(user.id),
                supabaseService.getNotifications(user.id),
                supabaseService.getAttendanceLog(user.id, today),
                supabaseService.getHolidays()
            ]);

            setNews(newsData);
            setTimesheets(timesheetData);
            setTasks(tasksData);
            setOnboardingPlan(onboardingData);
            setLeaveRequests(leaveRequestsData);
            setNotifications(notificationsData || []);
            setHolidays(holidaysData);

            // Attendance Logic
            if (attendanceLog) {
                // Map DB status to UI status
                // DB Statuses: PENDING, WORKING, ON_BREAK, COMPLETED
                const status = attendanceLog.status as 'WORKING' | 'ON_BREAK' | 'COMPLETED' | 'PENDING';
                setAttendanceStatus(status);

                if (attendanceLog.clock_in) {
                    const time = new Date(attendanceLog.clock_in).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                    setCheckInTime(time);
                }
            } else {
                setAttendanceStatus('PENDING');
                setCheckInTime(null);
            }

        } catch (error) {
            console.error("Error fetching dashboard data:", error);
        } finally {
            setLoading(false);
        }
    }, [user.id]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    // One-time effect removed to prevent invalid UUID errors.

    useEffect(() => {
        const completed = tasks.filter(t => t.status === 'completed').length;
        const pending = tasks.length - completed;
        setStats(prevStats => ({
            ...prevStats,
            tasks_completed: completed,
            pending_tasks: pending,
        }));
    }, [tasks]);

    const handleProfileUpdate = async (updates: Partial<Employee> & { location?: string }) => {
        try {
            // Remap UI fields to Database fields
            const { location, ...rest } = updates;
            const dbUpdates: Partial<SupabaseProfile> = {
                ...rest,
                ...(location && { office: location }), // Map location -> office
            } as any;

            await supabaseService.updateUserProfile(user.id, dbUpdates);

            // Update local state by merging
            // We need to map back for local state if needed, or just refresh
            const updatedProfile = { ...user, ...dbUpdates, office: location || user.office };
            onProfileUpdate(updatedProfile);
        } catch (error) {
            console.error("Failed to update profile:", error);
            throw error;
        }
    };

    // ... (existing handlers)

    const handleAddTask = async (task: Omit<Task, 'id' | 'created_at'>) => {
        await supabaseService.addTask(task);
        const updatedTasks = await supabaseService.getTasksByEmployee(user.id);
        setTasks(updatedTasks);
    };

    const handleUpdateTaskStatus = async (taskId: string, status: Task['status']) => {
        await supabaseService.updateTaskStatus(taskId, status);
        const updatedTasks = await supabaseService.getTasksByEmployee(user.id);
        setTasks(updatedTasks);
    };

    const handleUpdateTask = async (taskId: string, updates: { description: string, priority: Task['priority'] }) => {
        await supabaseService.updateTask(taskId, updates);
        const updatedTasks = await supabaseService.getTasksByEmployee(user.id);
        setTasks(updatedTasks);
    };

    const handleAddLeaveRequest = async (request: Omit<LeaveRequest, 'id' | 'created_at' | 'employee_name'>) => {
        await supabaseService.addLeaveRequest(request);
        const updatedRequests = await supabaseService.getLeaveRequestsByEmployee(user.id);
        setLeaveRequests(updatedRequests);
    };

    const handleCheckIn = async () => {
        // Optimistic Update
        const previousStatus = attendanceStatus;
        try {
            if (attendanceStatus === 'PENDING' || attendanceStatus === 'COMPLETED') {
                await supabaseService.clockInOut(user.id, 'IN');
            } else if (attendanceStatus === 'WORKING' || attendanceStatus === 'ON_BREAK') {
                await supabaseService.clockInOut(user.id, 'OUT');
            }
            await fetchData();
        } catch (error) {
            console.error("Check-in/out failed:", error);
            setAttendanceStatus(previousStatus); // Revert on error
            alert(`Action failed: ${error.message || 'Unknown error. Please run the DB Update Script.'}`);
        }
    };

    const handleTakeBreak = async () => {
        try {
            await supabaseService.clockInOut(user.id, 'BREAK_START');
            await fetchData();
        } catch (error: any) {
            console.error("Take break failed:", error);
            alert(`Failed to start break: ${error.message || 'Unknown error'}`);
        }
    };

    const handleResumeWork = async () => {
        try {
            await supabaseService.clockInOut(user.id, 'BREAK_END');
            await fetchData();
        } catch (error: any) {
            console.error("Resume work failed:", error);
            alert(`Failed to resume work: ${error.message || 'Unknown error'}`);
        }
    };

    // Fix: Map Supabase `Profile` type to `Employee` type for child components.
    const userAsEmployee: Employee = {
        id: user.id,
        employee_number: user.employee_code || '',
        first_name: user.first_name || '',
        last_name: user.last_name || '',
        email: user.email,
        job_title: user.job_title || '',
        department: user.department || 'N/A',
        hire_date: user.date_of_joining || user.created_at,
        status: formatProfileStatusToEmployeeStatus(user.status),
        manager: user.manager_id || 'N/A',
        location: user.office || 'N/A',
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
            case 'My Dashboard':
                return <Dashboard
                    stats={stats}
                    tasks={tasks.filter(t => t.status === 'pending')}
                    holidays={holidays}
                    userName={user.first_name || 'User'}
                    onCheckIn={handleCheckIn}
                    onTakeBreak={handleTakeBreak}
                    onResumeWork={handleResumeWork}
                    onNavigate={(view) => setActiveView(view as any)}
                    attendanceStatus={attendanceStatus}
                    checkInTime={checkInTime}
                />;
            case 'My Profile':
                // Fix: Use aliased component and mapped user data.
                return <ProfileView user={userAsEmployee} onUpdateProfile={handleProfileUpdate as any} />;
            case 'My Performance':
                return <MyPerformance userId={user.id} />;
            case 'My Timesheets':
                return <TimeTrackingView userId={user.id} />;
            case 'Employee Company News':
                return <News newsItems={news} />;
            case 'My Tasks / Agenda':
                return <TasksAndOnboarding
                    tasks={tasks}
                    onboardingPlan={onboardingPlan}
                    onAddTask={handleAddTask as any}
                    onUpdateTaskStatus={handleUpdateTaskStatus}
                    onUpdateTask={handleUpdateTask}
                    onOnboardingTaskUpdate={fetchData} // Refetch all data on task update
                    userId={user.id}
                />;
            case 'My Leave Requests':
                return <LeaveManagement userId={user.id} role={user.role} isAdmin={false} />;
            case 'My Documents':
                return <DocumentsCenter isAdmin={false} userId={user.id} />;
            case 'Notifications':
                return <Notifications notifications={notifications} />;
            case 'My Assets':
                return <MyAssets userId={user.id} />;
            case 'Payment Management':
                return <div className="p-6 space-y-4">
                    <h1 className="text-2xl font-bold text-gray-900">My Payslips</h1>
                    <PayslipHistory userId={user.id} isAdmin={false} />
                </div>;
            case 'Settings':
                return <Settings />;
            default:
                // Default to Dashboard view, which is aliased as 'My Dashboard' for employees
                return <Dashboard
                    stats={stats}
                    tasks={tasks}
                    holidays={holidays}
                    userName={user.first_name || 'User'}
                    onNavigate={(view) => setActiveView(view as any)}
                />;
        }
    };

    const userProp = {
        name: `${user.first_name || ''} ${user.last_name || ''}`.trim(),
        role: user.role,
        avatar: (user.first_name || ' ').charAt(0).toUpperCase(),
    };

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
                    onNavigate={(view) => setActiveView(view as any)}
                />

                <main className="flex-1 overflow-x-hidden overflow-y-auto bg-gray-100 p-4 sm:p-6 lg:p-8">
                    {renderContent()}
                </main>
            </div>
        </div>
    );
};