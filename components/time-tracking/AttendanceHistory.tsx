import React, { useState, useEffect } from 'react';
import * as supabaseService from '../../services/supabaseService';
import { AttendanceLog } from '../../types';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface AttendanceHistoryProps {
    userId: string;
}

export const AttendanceHistory: React.FC<AttendanceHistoryProps> = ({ userId }) => {
    // const { user } = useAuth(); // Removed
    const [logs, setLogs] = useState<AttendanceLog[]>([]);
    const [loading, setLoading] = useState(true);
    const [viewMonth, setViewMonth] = useState(new Date());

    useEffect(() => {
        if (userId) loadHistory();
    }, [userId, viewMonth]);

    const loadHistory = async () => {
        if (!userId) return;
        setLoading(true);
        const monthStr = viewMonth.toISOString().slice(0, 7); // YYYY-MM
        try {
            const data = await supabaseService.getAttendanceHistory(userId, monthStr);
            setLogs(data);
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    };

    const changeMonth = (delta: number) => {
        const newDate = new Date(viewMonth);
        newDate.setMonth(newDate.getMonth() + delta);
        setViewMonth(newDate);
    };

    return (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="p-4 border-b flex justify-between items-center bg-gray-50">
                <h3 className="font-semibold text-gray-700">Attendance History</h3>
                <div className="flex items-center space-x-2 bg-white rounded-md border p-1">
                    <button onClick={() => changeMonth(-1)} className="p-1 hover:bg-gray-100 rounded"><ChevronLeft className="w-4 h-4 text-gray-600" /></button>
                    <span className="text-sm font-medium w-24 text-center">{viewMonth.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</span>
                    <button onClick={() => changeMonth(1)} className="p-1 hover:bg-gray-100 rounded"><ChevronRight className="w-4 h-4 text-gray-600" /></button>
                </div>
            </div>

            <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                        <tr>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">In</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Out</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                        </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                        {loading ? (
                            <tr><td colSpan={4} className="px-6 py-4 text-center">Loading...</td></tr>
                        ) : logs.length === 0 ? (
                            <tr><td colSpan={4} className="px-6 py-8 text-center text-gray-500">No attendance records for this month.</td></tr>
                        ) : (
                            logs.map(log => (
                                <tr key={log.id} className="hover:bg-gray-50">
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                        {new Date(log.date).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric' })}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                                        {log.clock_in ? new Date(log.clock_in).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '-'}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                                        {log.clock_out ? new Date(log.clock_out).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '-'}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full 
                                            ${log.status === 'PRESENT' ? 'bg-green-100 text-green-800' :
                                                log.status === 'LATE' ? 'bg-yellow-100 text-yellow-800' :
                                                    log.status === 'ABSENT' ? 'bg-red-100 text-red-800' : 'bg-gray-100 text-gray-800'}`}>
                                            {log.status}
                                        </span>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
};
