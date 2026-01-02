import React, { useState, useEffect } from 'react';
import * as supabaseService from '../../services/supabaseService';
import { Clock, Calendar, Briefcase, Play, Square } from 'lucide-react';
import { AttendanceLog } from '../../types';

interface AttendanceWidgetProps {
    userId: string;
}

export const AttendanceWidget: React.FC<AttendanceWidgetProps> = ({ userId }) => {
    // const { user } = useAuth(); // Removed
    const [todayLog, setTodayLog] = useState<AttendanceLog | null>(null);
    const [loading, setLoading] = useState(true);
    const [currentTime, setCurrentTime] = useState(new Date());

    useEffect(() => {
        const timer = setInterval(() => setCurrentTime(new Date()), 1000);
        return () => clearInterval(timer);
    }, []);

    useEffect(() => {
        if (userId) loadTodayAttendance();
    }, [userId]);

    const loadTodayAttendance = async () => {
        if (!userId) return;
        const today = new Date().toISOString().split('T')[0];
        const log = await supabaseService.getAttendanceLog(userId, today);
        setTodayLog(log);
        setLoading(false);
    };

    const handleClockAction = async (action: 'IN' | 'OUT' | 'BREAK_START' | 'BREAK_END') => {
        if (!userId) return;
        setLoading(true);
        try {
            await supabaseService.clockInOut(userId, action);
            await loadTodayAttendance();
        } catch (error: any) {
            alert(error.message);
        } finally {
            setLoading(false);
        }
    };

    if (loading && !todayLog) return <div className="p-4 bg-white rounded-lg shadow animate-pulse h-48"></div>;

    const isClockedIn = todayLog?.clock_in && !todayLog?.clock_out;
    const startTime = todayLog?.clock_in ? new Date(todayLog.clock_in).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '--:--';
    const stopTime = todayLog?.clock_out ? new Date(todayLog.clock_out).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '--:--';

    return (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 flex flex-col items-center justify-center space-y-6">
            <div className="text-center">
                <h3 className="text-lg font-semibold text-gray-700">Today's Attendance</h3>
                <p className="text-3xl font-bold text-gray-900 font-mono mt-2">
                    {currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                </p>
                <div className="text-sm text-gray-500 mt-1">{new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}</div>

                {/* Status Badge */}
                {todayLog?.clock_in && (
                    <div className="mt-4">
                        {(() => {
                            const clockIn = new Date(todayLog.clock_in!);
                            // Normalize to local time minutes from start of day for easy comparison
                            // 9:30 AM = 9*60 + 30 = 570
                            // 9:45 AM = 9*60 + 45 = 585
                            // Note: This logic depends on the client's timezone matching office timezone if using getHours/minutes.
                            // Assuming ISO string is UTC and client converts correctly.

                            const hours = clockIn.getHours();
                            const minutes = clockIn.getMinutes();
                            const totalMinutes = hours * 60 + minutes;

                            let badgeColor = 'bg-gray-100 text-gray-800';
                            let statusText = 'Present';

                            if (totalMinutes < 570) {
                                // Before 9:30
                                badgeColor = 'bg-green-100 text-green-800 border border-green-200';
                                statusText = 'On Time';
                            } else if (totalMinutes >= 570 && totalMinutes <= 585) {
                                // 9:30 - 9:45 (Grace)
                                badgeColor = 'bg-lime-100 text-lime-800 border border-lime-200';
                                statusText = 'Grace Period';
                            } else {
                                // After 9:45
                                badgeColor = 'bg-red-100 text-red-800 border border-red-200';
                                statusText = 'Late Check-In';
                            }

                            return (
                                <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${badgeColor}`}>
                                    {statusText}
                                </span>
                            );
                        })()}
                    </div>
                )}
            </div>

            <div className="flex gap-8 w-full justify-center border-t border-b py-4">
                <div className="text-center">
                    <p className="text-xs text-gray-500 uppercase">Clock In</p>
                    <p className="font-semibold text-gray-800">{startTime}</p>
                </div>
                <div className="text-center">
                    <p className="text-xs text-gray-500 uppercase">Clock Out</p>
                    <p className="font-semibold text-gray-800">{stopTime}</p>
                </div>
                <div className="text-center">
                    <p className="text-xs text-gray-500 uppercase">Total Hrs</p>
                    <p className="font-semibold text-indigo-600">
                        {/* Simple calc for display, real calc happens on backend typically */}
                        {todayLog?.clock_in && isClockedIn
                            ? ((currentTime.getTime() - new Date(todayLog.clock_in).getTime()) / (1000 * 60 * 60)).toFixed(2)
                            : '0.00'}
                    </p>
                </div>
            </div>

            <div className="flex gap-2 flex-col items-center">
                {(!todayLog || todayLog.status === 'PENDING' || todayLog.status === 'COMPLETED') && (
                    <button
                        onClick={() => handleClockAction('IN')}
                        disabled={loading}
                        className="w-48 h-48 rounded-full flex flex-col items-center justify-center transition-all transform hover:scale-105 bg-green-50 text-green-600 border-4 border-green-100 hover:bg-green-100 focus:outline-none focus:ring-4 focus:ring-green-200"
                    >
                        <Play className="w-12 h-12 mb-2 fill-current" />
                        <span className="text-xl font-bold">{todayLog?.status === 'COMPLETED' ? 'Clock In Again' : 'Clock In'}</span>
                    </button>
                )}

                {(todayLog?.status === 'WORKING') && (
                    <div className="flex flex-col gap-4">
                        <button
                            onClick={() => handleClockAction('OUT')}
                            disabled={loading}
                            className="w-48 h-48 rounded-full flex flex-col items-center justify-center transition-all transform hover:scale-105 bg-red-50 text-red-600 border-4 border-red-100 hover:bg-red-100 focus:outline-none focus:ring-4 focus:ring-red-200"
                        >
                            <Square className="w-12 h-12 mb-2 fill-current" />
                            <span className="text-xl font-bold">Clock Out</span>
                        </button>
                        <button
                            onClick={() => handleClockAction('BREAK_START')}
                            className="px-6 py-2 bg-indigo-100 text-indigo-700 rounded-full hover:bg-indigo-200 transition-colors font-semibold"
                        >
                            Take a Break
                        </button>
                    </div>
                )}

                {(todayLog?.status === 'ON_BREAK') && (
                    <button
                        onClick={() => handleClockAction('BREAK_END')}
                        disabled={loading}
                        className="w-48 h-48 rounded-full flex flex-col items-center justify-center transition-all transform hover:scale-105 bg-yellow-50 text-yellow-600 border-4 border-yellow-100 hover:bg-yellow-100 focus:outline-none focus:ring-4 focus:ring-yellow-200"
                    >
                        <Play className="w-12 h-12 mb-2 fill-current" />
                        <span className="text-xl font-bold">Resume Work</span>
                    </button>
                )}
            </div>

            {todayLog?.status === 'COMPLETED' && todayLog.clock_out && (
                <div className="bg-green-50 text-green-700 px-4 py-2 rounded-lg text-sm mt-4">
                    Attendance for today is currently marked as completed.
                </div>
            )}
        </div>
    );
};
