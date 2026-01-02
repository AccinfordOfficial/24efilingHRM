import React, { useState, useEffect, useCallback } from 'react';
import { LeaveType, LeaveRequest, Holiday, UserRole } from '../../types';
import * as supabaseService from '../../services/supabaseService';
import { LeaveBalance } from './LeaveBalance';
import { LeaveCalendar } from './LeaveCalendar';
import { LeaveRequestList } from './LeaveRequestList';
import { LeaveRequestForm } from './LeaveRequestForm';
import { LeaveTypesConfig } from './LeaveTypesConfig';
import { HolidaysConfig } from './HolidaysConfig';
import { Calendar, List, Settings, PlusCircle } from 'lucide-react';

interface LeaveManagementProps {
    userId: string;
    role: UserRole;
    isAdmin: boolean;
}

export const LeaveManagement: React.FC<LeaveManagementProps> = ({ userId, role, isAdmin }) => {
    const [activeTab, setActiveTab] = useState<'Overview' | 'Requests' | 'Config'>('Overview');
    const [loading, setLoading] = useState(true);

    // Data
    const [leaveTypes, setLeaveTypes] = useState<LeaveType[]>([]);
    const [leaveRequests, setLeaveRequests] = useState<LeaveRequest[]>([]);
    const [holidays, setHolidays] = useState<Holiday[]>([]);

    const [isRequestModalOpen, setIsRequestModalOpen] = useState(false);

    const fetchData = useCallback(async () => {
        setLoading(true);
        try {
            const [typesData, holidaysData, requestsData] = await Promise.all([
                supabaseService.getLeaveTypes(),
                supabaseService.getHolidays(),
                isAdmin ? supabaseService.getAllLeaveRequests() : supabaseService.getLeaveRequestsByEmployee(userId)
            ]);
            setLeaveTypes(typesData);
            setHolidays(holidaysData);
            setLeaveRequests(requestsData);
        } catch (error) {
            console.error("Failed to fetch leave data", error);
        } finally {
            setLoading(false);
        }
    }, [isAdmin, userId]);

    // Calculate balances here to pass to both LeaveBalance and LeaveRequestForm
    const leaveBalances = React.useMemo(() => {
        return leaveTypes.map(type => {
            const used = leaveRequests
                .filter(req => req.leave_type_id === type.id && (req.status === 'Approved' || req.status === 'Pending'))
                .reduce((acc, req) => acc + (req.days || 0), 0);

            return {
                typeId: type.id,
                total: type.days_allowed,
                used: used,
                remaining: Math.max(0, type.days_allowed - used)
            };
        });
    }, [leaveTypes, leaveRequests]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    const handleCreateRequest = async (data: any) => {
        await supabaseService.addLeaveRequest(data);
        fetchData();
    };

    const handleUpdateStatus = async (id: string, status: LeaveRequest['status'], rejectionReason?: string) => {
        try {
            await supabaseService.updateLeaveRequestStatus(id, status, rejectionReason, userId);
            fetchData();
        } catch (error: any) {
            console.error("Update failed:", error);
            alert(`Failed to update status: ${error.message || 'Unknown error'}`);
        }
    };

    // Config Handlers
    const handleSaveType = async (type: Partial<LeaveType>) => {
        await supabaseService.saveLeaveType(type);
        setLeaveTypes(await supabaseService.getLeaveTypes());
    };

    const handleDeleteType = async (id: string) => {
        await supabaseService.deleteLeaveType(id);
        setLeaveTypes(await supabaseService.getLeaveTypes());
    };

    const handleSaveHoliday = async (holiday: Partial<Holiday>) => {
        await supabaseService.saveHoliday(holiday);
        setHolidays(await supabaseService.getHolidays());
    };

    const handleDeleteHoliday = async (id: string) => {
        await supabaseService.deleteHoliday(id);
        setHolidays(await supabaseService.getHolidays());
    };


    if (loading) {
        return <div className="p-8 text-center text-gray-500">Loading leave data...</div>;
    }

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <h1 className="text-2xl font-bold text-gray-900">Leave Management</h1>
                <div className="flex items-center bg-white p-1 rounded-lg border border-gray-200 shadow-sm">
                    <button
                        onClick={() => setActiveTab('Overview')}
                        className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-all ${activeTab === 'Overview' ? 'bg-gray-100 text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
                    >
                        <Calendar className="w-4 h-4" /> Overview
                    </button>
                    <button
                        onClick={() => setActiveTab('Requests')}
                        className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-all ${activeTab === 'Requests' ? 'bg-gray-100 text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
                    >
                        <List className="w-4 h-4" /> Requests
                    </button>
                    {isAdmin && (
                        <button
                            onClick={() => setActiveTab('Config')}
                            className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-all ${activeTab === 'Config' ? 'bg-gray-100 text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
                        >
                            <Settings className="w-4 h-4" /> Configuration
                        </button>
                    )}
                </div>
            </div>

            {/* Quick Action for Employees */}
            {!isAdmin && (
                <div className="flex justify-end">
                    <button
                        onClick={() => setIsRequestModalOpen(true)}
                        className="flex items-center gap-2 px-4 py-2 bg-gray-900 text-white rounded-xl hover:bg-gray-800 transition-colors shadow-lg shadow-gray-200"
                    >
                        <PlusCircle className="w-5 h-5" /> Request Leave
                    </button>
                </div>
            )}

            {activeTab === 'Overview' && (
                <div className="space-y-6 animate-fade-in">
                    {/* Balances - Show for everyone. Admin sees own balance or skip? Admin usually doesn't apply leave in small systems, but having it is fine. */}
                    {/* If Admin view, maybe show summary of who is on leave today? */}
                    {!isAdmin && <LeaveBalance leaveTypes={leaveTypes} leaveRequests={leaveRequests} />}

                    {/* Calendar */}
                    <LeaveCalendar requests={leaveRequests} holidays={holidays} />
                </div>
            )}

            {activeTab === 'Requests' && (
                <div className="animate-fade-in">
                    <LeaveRequestList
                        requests={leaveRequests}
                        isAdmin={isAdmin}
                        onUpdateStatus={handleUpdateStatus}
                    />
                </div>
            )}

            {activeTab === 'Config' && isAdmin && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 animate-fade-in">
                    <LeaveTypesConfig
                        leaveTypes={leaveTypes}
                        onSave={handleSaveType}
                        onDelete={handleDeleteType}
                    />
                    <HolidaysConfig
                        holidays={holidays}
                        onSave={handleSaveHoliday}
                        onDelete={handleDeleteHoliday}
                    />
                </div>
            )}

            {isRequestModalOpen && (
                <LeaveRequestForm
                    leaveTypes={leaveTypes}
                    leaveBalances={leaveBalances}
                    employeeId={userId}
                    onSubmit={handleCreateRequest}
                    onCancel={() => setIsRequestModalOpen(false)}
                />
            )}
        </div>
    );
};
