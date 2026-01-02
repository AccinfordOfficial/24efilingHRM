import React, { useState } from 'react';
import type { Holiday } from '../types';

interface CalendarProps {
    holidays: Holiday[];
}

export const Calendar: React.FC<CalendarProps> = ({ holidays }) => {
    const [currentDate, setCurrentDate] = useState(new Date());

    const holidaysByDate = holidays.reduce((acc, holiday) => {
        const date = new Date(holiday.date).toDateString();
        if (!acc[date]) {
            acc[date] = [];
        }
        acc[date].push(holiday.name);
        return acc;
    }, {} as Record<string, string[]>);


    const startOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
    const endOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0);
    const startDate = new Date(startOfMonth);
    startDate.setDate(startDate.getDate() - startOfMonth.getDay());
    const endDate = new Date(endOfMonth);
    endDate.setDate(endDate.getDate() + (6 - endOfMonth.getDay()));

    const days = [];
    let day = startDate;

    while (day <= endDate) {
        days.push(new Date(day));
        day.setDate(day.getDate() + 1);
    }
    
    const changeMonth = (offset: number) => {
        setCurrentDate(prev => {
            const newDate = new Date(prev);
            newDate.setMonth(prev.getMonth() + offset);
            return newDate;
        });
    };

    const weekDays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

    return (
        <div className="bg-white p-6 rounded-lg shadow-sm">
            <div className="flex justify-between items-center mb-4">
                <button onClick={() => changeMonth(-1)} className="p-2 rounded-md hover:bg-gray-100">&larr;</button>
                <h1 className="text-xl font-bold text-gray-800">
                    {currentDate.toLocaleString('default', { month: 'long', year: 'numeric' })}
                </h1>
                <button onClick={() => changeMonth(1)} className="p-2 rounded-md hover:bg-gray-100">&rarr;</button>
            </div>
            <div className="grid grid-cols-7 gap-1 text-center">
                {weekDays.map(d => <div key={d} className="font-semibold text-sm text-gray-600 py-2">{d}</div>)}
                {days.map((d, i) => {
                    const isToday = d.toDateString() === new Date().toDateString();
                    const isCurrentMonth = d.getMonth() === currentDate.getMonth();
                    const dayHolidays = holidaysByDate[d.toDateString()] || [];

                    return (
                        <div key={i} className={`border rounded-md p-2 h-28 flex flex-col ${isCurrentMonth ? 'bg-white' : 'bg-gray-50 text-gray-400'}`}>
                            <span className={`self-end text-sm font-semibold ${isToday ? 'bg-primary-600 text-white rounded-full w-6 h-6 flex items-center justify-center' : ''}`}>
                                {d.getDate()}
                            </span>
                            <div className="text-left text-xs mt-1 overflow-y-auto">
                                {dayHolidays.map((holiday, idx) => (
                                    <div key={idx} className="bg-green-100 text-green-800 rounded px-1 mb-1 truncate">{holiday}</div>
                                ))}
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};
