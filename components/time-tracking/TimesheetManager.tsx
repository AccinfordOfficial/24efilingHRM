import React, { useState, useEffect } from 'react';
import * as supabaseService from '../../services/supabaseService';
import { TimesheetEntry } from '../../types';
import { Plus, Trash2, Send } from 'lucide-react';

interface TimesheetManagerProps {
    userId: string;
}

export const TimesheetManager: React.FC<TimesheetManagerProps> = ({ userId }) => {
    const [entries, setEntries] = useState<TimesheetEntry[]>([]);
    const [loading, setLoading] = useState(true);
    const [weekStart, setWeekStart] = useState<Date>(getRecentMonday(new Date()));

    // Form
    const [showForm, setShowForm] = useState(false);
    const [formData, setFormData] = useState({
        date: new Date().toISOString().split('T')[0],
        description: '',
        hours: 0,
        billable: true
    });

    function getRecentMonday(d: Date) {
        d = new Date(d);
        var day = d.getDay(), diff = d.getDate() - day + (day === 0 ? -6 : 1);
        return new Date(d.setDate(diff));
    }

    useEffect(() => {
        if (userId) loadTimesheets();
    }, [userId, weekStart]);

    const loadTimesheets = async () => {
        if (!userId) return;
        setLoading(true);
        const startStr = weekStart.toISOString().split('T')[0];
        const end = new Date(weekStart);
        end.setDate(end.getDate() + 6);
        const endStr = end.toISOString().split('T')[0];

        try {
            const data = await supabaseService.getTimesheetEntries(userId, startStr, endStr);
            setEntries(data);
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    };

    const handleSubmitEntry = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!userId) return;
        try {
            await supabaseService.saveTimesheetEntry({
                employee_id: userId,
                date: formData.date,
                description: formData.description,
                hours: Number(formData.hours),
                billable: formData.billable,
                status: 'DRAFT'
            } as any);
            setShowForm(false);
            setFormData({ date: new Date().toISOString().split('T')[0], description: '', hours: 0, billable: true });
            loadTimesheets();
        } catch (err: any) {
            alert(err.message);
        }
    };

    const handleDelete = async (id: string) => {
        if (confirm("Delete this entry?")) {
            await supabaseService.deleteTimesheetEntry(id);
            loadTimesheets();
        }
    };

    // Group entries by date for display
    const days = [];
    for (let i = 0; i < 7; i++) {
        const d = new Date(weekStart);
        d.setDate(d.getDate() + i);
        days.push(d);
    }

    return (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 space-y-6">
            <div className="flex justify-between items-center">
                <h3 className="font-semibold text-gray-700">Weekly Timesheet</h3>
                <div className="flex gap-2">
                    <button
                        onClick={() => setShowForm(!showForm)}
                        className="flex items-center gap-2 bg-indigo-600 text-white px-3 py-2 rounded-md hover:bg-indigo-700 text-sm"
                    >
                        <Plus className="w-4 h-4" /> Add Time
                    </button>
                </div>
            </div>

            {showForm && (
                <div className="bg-gray-50 p-4 rounded-lg border">
                    <form onSubmit={handleSubmitEntry} className="grid grid-cols-1 md:grid-cols-5 gap-4 items-end">
                        <div className="md:col-span-1">
                            <label className="block text-xs font-medium text-gray-500 mb-1">Date</label>
                            <input type="date" required className="w-full border rounded p-2 text-sm" value={formData.date} onChange={e => setFormData({ ...formData, date: e.target.value })} />
                        </div>
                        <div className="md:col-span-2">
                            <label className="block text-xs font-medium text-gray-500 mb-1">Description</label>
                            <input type="text" required className="w-full border rounded p-2 text-sm" placeholder="Task description..." value={formData.description} onChange={e => setFormData({ ...formData, description: e.target.value })} />
                        </div>
                        <div className="md:col-span-1">
                            <label className="block text-xs font-medium text-gray-500 mb-1">Hours</label>
                            <input type="number" step="0.5" required className="w-full border rounded p-2 text-sm" value={formData.hours} onChange={e => setFormData({ ...formData, hours: Number(e.target.value) })} />
                        </div>
                        <div className="md:col-span-1 flex items-center justify-end gap-2">
                            <button type="submit" className="bg-green-600 text-white px-4 py-2 rounded text-sm hover:bg-green-700 w-full">Save</button>
                        </div>
                    </form>
                </div>
            )}

            <div className="space-y-4">
                {days.map(day => {
                    const dateStr = day.toISOString().split('T')[0];
                    const dayEntries = entries.filter(e => e.date === dateStr);
                    const isToday = dateStr === new Date().toISOString().split('T')[0];

                    return (
                        <div key={dateStr} className={`border rounded-lg p-3 ${isToday ? 'bg-blue-50 border-blue-100' : 'bg-white'}`}>
                            <div className="flex justify-between items-start mb-2">
                                <div className="font-medium text-gray-900 flex items-center gap-2">
                                    {day.toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })}
                                    {isToday && <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full">Today</span>}
                                </div>
                                <div className="text-sm font-semibold text-gray-600">
                                    {dayEntries.reduce((acc, cur) => acc + cur.hours, 0)} hrs
                                </div>
                            </div>

                            {dayEntries.length > 0 ? (
                                <div className="space-y-2">
                                    {dayEntries.map(entry => (
                                        <div key={entry.id} className="flex justify-between items-center text-sm bg-gray-50 p-2 rounded border border-gray-100">
                                            <span>{entry.description}</span>
                                            <div className="flex items-center gap-4">
                                                <span className="font-mono">{entry.hours}h</span>
                                                <span className={`text-xs px-2 py-0.5 rounded-full ${entry.status === 'APPROVED' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}`}>{entry.status}</span>
                                                {entry.status === 'DRAFT' && <button onClick={() => handleDelete(entry.id)} className="text-red-500 hover:text-red-700"><Trash2 className="w-3 h-3" /></button>}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="text-xs text-gray-400 italic">No entries logged.</div>
                            )}
                        </div>
                    );
                })}
            </div>
        </div>
    );
};
