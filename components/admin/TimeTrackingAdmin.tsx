import React, { useState, useEffect } from 'react';
import { TimesheetEntry, AttendanceLog } from '../../types';
import * as supabaseService from '../../services/supabaseService';
import { Clock, CheckCircle, XCircle, AlertCircle } from 'lucide-react';

interface TimeTrackingAdminProps {
    timesheets: any[]; // Using any to accommodate the joined structure logic from service
}

export const TimeTrackingAdmin: React.FC<TimeTrackingAdminProps> = ({ timesheets: initialTimesheets }) => {
    const [activeTab, setActiveTab] = useState<'ATTENDANCE' | 'TIMESHEETS'>('ATTENDANCE');
    const [timesheets, setTimesheets] = useState(initialTimesheets);
    const [attendanceLogs, setAttendanceLogs] = useState<any[]>([]);
    const [selectedDate, setSelectedDate] = useState(() => {
        const d = new Date();
        const year = d.getFullYear();
        const month = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    });
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (activeTab === 'ATTENDANCE') {
            loadAttendance();
        }
    }, [selectedDate, activeTab]);

    const loadAttendance = async () => {
        setLoading(true);
        const logs = await supabaseService.getDailyAttendance(selectedDate);
        setAttendanceLogs(logs);
        setLoading(false);
    };

    const handleUpdateStatus = async (id: string, status: 'APPROVED' | 'REJECTED') => {
        setLoading(true);
        try {
            await supabaseService.supabase.from('timesheet_entries').update({ status }).eq('id', id);
            const updatedTimesheets = await supabaseService.getAllTimesheets();
            setTimesheets(updatedTimesheets);
        } catch (error) {
            console.error("Failed to update timesheet", error);
        } finally {
            setLoading(false);
        }
    };

    const formatTime = (isoString?: string | null) => {
        if (!isoString) return '--:--';
        return new Date(isoString).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    };

    const getStatusBadge = (log: AttendanceLog) => {
        // Logic similar to AttendanceWidget but for admin view
        if (!log.clock_in) return <span className="px-2 py-1 bg-gray-100 text-gray-600 rounded text-xs">Absent</span>;

        const clockIn = new Date(log.clock_in);
        const hours = clockIn.getHours();
        const minutes = clockIn.getMinutes();
        const totalMinutes = hours * 60 + minutes;

        // 9:30 AM = 570, 9:45 AM = 585
        if (totalMinutes < 570) {
            return <span className="px-2 py-1 bg-green-100 text-green-800 rounded text-xs border border-green-200">On Time</span>;
        } else if (totalMinutes <= 585) {
            return <span className="px-2 py-1 bg-lime-100 text-lime-800 rounded text-xs border border-lime-200">Grace Period</span>;
        } else {
            return <span className="px-2 py-1 bg-red-100 text-red-800 rounded text-xs border border-red-200">Late</span>;
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex space-x-1 bg-gray-100 p-1 rounded-lg w-fit">
                <button
                    className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${activeTab === 'ATTENDANCE' ? 'bg-white text-indigo-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
                    onClick={() => setActiveTab('ATTENDANCE')}
                >
                    Daily Attendance
                </button>
                <button
                    className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${activeTab === 'TIMESHEETS' ? 'bg-white text-indigo-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
                    onClick={() => setActiveTab('TIMESHEETS')}
                >
                    Timesheet Approvals
                </button>
            </div>

            {activeTab === 'ATTENDANCE' && (
                <div className="bg-white rounded-lg shadow-sm">
                    <div className="p-4 border-b flex justify-between items-center">
                        <h2 className="text-lg font-bold text-gray-800">Attendance Log</h2>
                        <div className="flex items-center space-x-2">
                            <span className="text-sm text-gray-500">Date:</span>
                            <input
                                type="date"
                                value={selectedDate}
                                onChange={(e) => setSelectedDate(e.target.value)}
                                className="border rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                            />
                        </div>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-gray-200">
                            <thead className="bg-gray-50">
                                <tr>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Employee</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Department</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Check In</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Check Out</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Arrival</th>
                                </tr>
                            </thead>
                            <tbody className="bg-white divide-y divide-gray-200">
                                {loading ? (
                                    <tr><td colSpan={6} className="px-6 py-4 text-center text-gray-500">Loading...</td></tr>
                                ) : attendanceLogs.length === 0 ? (
                                    <tr><td colSpan={6} className="px-6 py-4 text-center text-gray-500">No attendance records found for this date.</td></tr>
                                ) : (
                                    attendanceLogs.map(log => (
                                        <tr key={log.id}>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <div className="text-sm font-medium text-gray-900">{log.employee_name}</div>
                                                <div className="text-xs text-gray-500">{log.job_title}</div>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{log.department || '-'}</td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 flex items-center gap-2">
                                                {log.clock_in ? <Clock className="w-4 h-4 text-green-500" /> : <Clock className="w-4 h-4 text-gray-300" />}
                                                {formatTime(log.clock_in)}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                                {formatTime(log.clock_out)}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm">
                                                <span className={`px-2 py-1 text-xs font-semibold rounded-full ${log.status === 'WORKING' ? 'bg-blue-100 text-blue-700' :
                                                    log.status === 'COMPLETED' ? 'bg-gray-100 text-gray-700' :
                                                        log.status === 'ON_BREAK' ? 'bg-yellow-100 text-yellow-700' :
                                                            'bg-gray-100 text-gray-500'
                                                    }`}>
                                                    {log.status}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm">
                                                {getStatusBadge(log)}
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {activeTab === 'TIMESHEETS' && (
                <div className="bg-white rounded-lg shadow-sm">
                    <div className="p-4 border-b">
                        <h1 className="text-xl font-bold text-gray-800">Time Tracking - Approvals</h1>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-gray-200">
                            <thead className="bg-gray-50">
                                <tr>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Employee</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Period</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Total Hours</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="bg-white divide-y divide-gray-200">
                                {timesheets.map(ts => (
                                    <tr key={ts.id}>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{ts.employee_name || 'N/A'}</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{new Date(ts.period_start).toLocaleDateString()} - {new Date(ts.period_end).toLocaleDateString()}</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{ts.total_hours || 'N/A'}</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm">
                                            <span className={`px-2 py-1 text-xs font-semibold rounded-full ${ts.status === 'APPROVED' ? 'bg-green-100 text-green-700' :
                                                ts.status === 'SUBMITTED' ? 'bg-yellow-100 text-yellow-700' :
                                                    ts.status === 'REJECTED' ? 'bg-red-100 text-red-700' :
                                                        'bg-gray-100 text-gray-700'
                                                }`}>
                                                {ts.status}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                                            {ts.status === 'SUBMITTED' && (
                                                <div className="flex space-x-2">
                                                    <button onClick={() => handleUpdateStatus(ts.id, 'APPROVED')} disabled={loading} className="text-green-600 hover:text-green-900">Approve</button>
                                                    <button onClick={() => handleUpdateStatus(ts.id, 'REJECTED')} disabled={loading} className="text-red-600 hover:text-red-900">Reject</button>
                                                </div>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                        {timesheets.length === 0 && <div className="text-center py-12 text-gray-500">No timesheets submitted for review.</div>}
                    </div>
                </div>
            )}
        </div>
    );
};
