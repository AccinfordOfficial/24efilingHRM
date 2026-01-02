import React, { useState } from 'react';
import { AttendanceWidget } from './AttendanceWidget';
import { AttendanceHistory } from './AttendanceHistory';
import { TimesheetManager } from './TimesheetManager';
import { Clock, Briefcase } from 'lucide-react';

interface TimeTrackingViewProps {
    userId: string;
}

export const TimeTrackingView: React.FC<TimeTrackingViewProps> = ({ userId }) => {
    const [activeTab, setActiveTab] = useState<'ATTENDANCE' | 'TIMESHEET'>('ATTENDANCE');

    return (
        <div className="p-6 max-w-7xl mx-auto space-y-6">
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">My Time & Attendance</h1>
                    <p className="text-gray-500">Track your work hours and submit timesheets.</p>
                </div>
                <div className="flex bg-white rounded-lg border shadow-sm p-1">
                    <button
                        onClick={() => setActiveTab('ATTENDANCE')}
                        className={`px-4 py-2 rounded-md text-sm font-medium flex items-center gap-2 transition-all ${activeTab === 'ATTENDANCE' ? 'bg-indigo-50 text-indigo-700 shadow-sm' : 'text-gray-600 hover:text-gray-900'}`}
                    >
                        <Clock className="w-4 h-4" /> Attendance
                    </button>
                    <button
                        onClick={() => setActiveTab('TIMESHEET')}
                        className={`px-4 py-2 rounded-md text-sm font-medium flex items-center gap-2 transition-all ${activeTab === 'TIMESHEET' ? 'bg-indigo-50 text-indigo-700 shadow-sm' : 'text-gray-600 hover:text-gray-900'}`}
                    >
                        <Briefcase className="w-4 h-4" /> Timesheets
                    </button>
                </div>
            </div>

            {activeTab === 'ATTENDANCE' && (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <div className="lg:col-span-1">
                        <AttendanceWidget userId={userId} />
                    </div>
                    <div className="lg:col-span-2">
                        <AttendanceHistory userId={userId} />
                    </div>
                </div>
            )}

            {activeTab === 'TIMESHEET' && (
                <TimesheetManager userId={userId} />
            )}
        </div>
    );
};
