import React, { useState } from 'react';
import { LeaveRequest, Holiday } from '../../types';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface LeaveCalendarProps {
    requests: LeaveRequest[];
    holidays: Holiday[];
}

export const LeaveCalendar: React.FC<LeaveCalendarProps> = ({ requests, holidays }) => {
    const [currentDate, setCurrentDate] = useState(new Date());

    const getDaysInMonth = (year: number, month: number) => new Date(year, month + 1, 0).getDate();
    const getFirstDayOfMonth = (year: number, month: number) => new Date(year, month, 1).getDay();

    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();

    const daysInMonth = getDaysInMonth(year, month);
    const firstDay = getFirstDayOfMonth(year, month);
    // Adjust for Monday start if needed, currently Sunday start (0)

    const prevMonth = () => setCurrentDate(new Date(year, month - 1, 1));
    const nextMonth = () => setCurrentDate(new Date(year, month + 1, 1));
    const today = () => setCurrentDate(new Date());

    const days = [];
    // Padding
    for (let i = 0; i < firstDay; i++) {
        days.push(null);
    }
    // Days
    for (let i = 1; i <= daysInMonth; i++) {
        days.push(new Date(year, month, i));
    }

    const isSameDay = (d1: Date, d2: Date) => d1.toDateString() === d2.toDateString();

    const getEventsForDay = (date: Date) => {
        const events = [];

        // Holidays
        const holiday = holidays.find(h => isSameDay(new Date(h.date), date));
        if (holiday) {
            events.push({ type: 'holiday', title: holiday.name, color: '#EF4444' });
        }

        // Leaves
        requests.forEach(req => {
            if (req.status !== 'Rejected') {
                const start = new Date(req.start_date);
                const end = new Date(req.end_date);
                // Reset time for comparison
                start.setHours(0, 0, 0, 0);
                end.setHours(23, 59, 59, 999);
                const d = new Date(date);
                d.setHours(12, 0, 0, 0); // middle of day to avoid timezone weirdness

                if (d >= start && d <= end) {
                    events.push({
                        type: 'leave',
                        title: req.employee_name || 'Employee',
                        color: req.leave_type_color || '#3B82F6',
                        status: req.status
                    });
                }
            }
        });

        return events;
    };

    const monthNames = ["January", "February", "March", "April", "May", "June",
        "July", "August", "September", "October", "November", "December"
    ];

    return (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="p-4 border-b border-gray-100 flex justify-between items-center">
                <h3 className="text-lg font-bold text-gray-900">{monthNames[month]} {year}</h3>
                <div className="flex items-center gap-2">
                    <button onClick={prevMonth} className="p-2 hover:bg-gray-100 rounded-lg text-gray-600"><ChevronLeft className="w-5 h-5" /></button>
                    <button onClick={today} className="px-3 py-1 text-sm font-medium hover:bg-gray-100 rounded-lg text-gray-600 border border-gray-200">Today</button>
                    <button onClick={nextMonth} className="p-2 hover:bg-gray-100 rounded-lg text-gray-600"><ChevronRight className="w-5 h-5" /></button>
                </div>
            </div>

            <div className="grid grid-cols-7 border-b border-gray-100 bg-gray-50">
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => (
                    <div key={d} className="py-2 text-center text-xs font-semibold text-gray-500 uppercase tracking-wide">
                        {d}
                    </div>
                ))}
            </div>

            <div className="grid grid-cols-7 auto-rows-fr bg-gray-200 gap-px border-b border-gray-200">
                {days.map((date, idx) => {
                    if (!date) {
                        return <div key={`empty-${idx}`} className="bg-gray-50/50 min-h-[120px]"></div>;
                    }

                    const events = getEventsForDay(date);
                    const isToday = isSameDay(date, new Date());

                    return (
                        <div key={date.toISOString()} className={`bg-white min-h-[120px] p-2 transition-colors hover:bg-gray-50 ${isToday ? 'bg-blue-50/30' : ''}`}>
                            <div className={`text-sm font-medium mb-1 ${isToday ? 'text-blue-600 w-7 h-7 flex items-center justify-center bg-blue-100 rounded-full' : 'text-gray-700'}`}>
                                {date.getDate()}
                            </div>
                            <div className="space-y-1">
                                {events.map((evt, i) => (
                                    <div
                                        key={i}
                                        className="text-xs px-2 py-1 rounded truncate shadow-sm text-white"
                                        style={{ backgroundColor: evt.color, opacity: evt.status === 'Pending' ? 0.7 : 1 }}
                                        title={evt.title}
                                    >
                                        {evt.title}
                                    </div>
                                ))}
                                {events.length > 3 && (
                                    <div className="text-xs text-gray-400 pl-1">+{events.length - 3} more</div>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};
