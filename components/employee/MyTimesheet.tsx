import React, { useState, useMemo } from 'react';
import type { Timesheet, TimesheetEntry } from '../../types';
import * as supabaseService from '../../services/supabaseService';

interface MyTimesheetProps {
    employeeId: string;
    existingTimesheets: Timesheet[];
}

const weekDays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export const MyTimesheet: React.FC<MyTimesheetProps> = ({ employeeId, existingTimesheets }) => {
    const [entries, setEntries] = useState<Omit<TimesheetEntry, 'id' | 'timesheet_id'>[]>([
        { work_date: '', project_name: '', task_description: '', hours: 0 },
    ]);
    const [loading, setLoading] = useState(false);

    const totalHours = useMemo(() => entries.reduce((sum, entry) => sum + (Number(entry.hours) || 0), 0), [entries]);

    const handleEntryChange = (index: number, field: keyof typeof entries[0], value: string | number) => {
        const newEntries = [...entries];
        newEntries[index] = { ...newEntries[index], [field]: value };
        setEntries(newEntries);
    };

    const addRow = () => {
        setEntries([...entries, { work_date: '', project_name: '', task_description: '', hours: 0 }]);
    };
    
    const handleSubmit = async () => {
        setLoading(true);
        try {
            const today = new Date();
            const period_start = new Date(today.setDate(today.getDate() - today.getDay() + 1)).toISOString().split('T')[0];
            const period_end = new Date(today.setDate(today.getDate() - today.getDay() + 7)).toISOString().split('T')[0];
            
            const timesheet: Omit<Timesheet, 'id' | 'employee_name' | 'total_hours'> = {
                employee_id: employeeId,
                period_start,
                period_end,
                status: 'SUBMITTED',
                submitted_at: new Date().toISOString(),
            };
            
            await supabaseService.addTimesheet(timesheet, entries);
            alert('Timesheet submitted successfully!');
            setEntries([{ work_date: '', project_name: '', task_description: '', hours: 0 }]);

        } catch (error) {
            console.error("Failed to submit timesheet", error);
            alert('Failed to submit timesheet.');
        } finally {
            setLoading(false);
        }
    };


    return (
        <div className="space-y-6">
            <div className="bg-white rounded-lg shadow-sm">
                <div className="p-4 border-b flex justify-between items-center">
                    <h1 className="text-xl font-bold text-gray-800">My Weekly Timesheet</h1>
                </div>
                <div className="p-6 space-y-4">
                    <div className="overflow-x-auto">
                         <table className="min-w-full">
                            <thead>
                                <tr>
                                    <th className="px-2 py-2 text-left text-xs font-medium text-gray-500 uppercase">Project</th>
                                    <th className="px-2 py-2 text-left text-xs font-medium text-gray-500 uppercase">Task</th>
                                    {weekDays.map(day => <th key={day} className="px-2 py-2 text-center text-xs font-medium text-gray-500 uppercase">{day}</th>)}
                                    <th className="px-2 py-2 text-center text-xs font-medium text-gray-500 uppercase">Total</th>
                                </tr>
                            </thead>
                            <tbody>
                                {entries.map((entry, index) => (
                                    <tr key={index}>
                                        <td className="p-1"><input type="text" className="w-full border-gray-300 rounded-md text-sm" value={entry.project_name} onChange={e => handleEntryChange(index, 'project_name', e.target.value)} /></td>
                                        <td className="p-1"><input type="text" className="w-full border-gray-300 rounded-md text-sm" value={entry.task_description} onChange={e => handleEntryChange(index, 'task_description', e.target.value)}/></td>
                                        {/* Simplified hour entry for demo */}
                                        <td className="p-1" colSpan={7}><input type="number" step="0.5" className="w-full border-gray-300 rounded-md text-sm" placeholder="Total hours for this task" value={entry.hours} onChange={e => handleEntryChange(index, 'hours', parseFloat(e.target.value) || 0)}/></td>
                                        <td className="p-1 text-center font-medium">{Number(entry.hours).toFixed(1)}</td>
                                    </tr>
                                ))}
                            </tbody>
                         </table>
                    </div>
                     <button onClick={addRow} className="text-sm text-primary-600 hover:underline">+ Add another line</button>
                    <div className="flex justify-end items-center pt-4 border-t">
                        <span className="font-bold text-lg mr-4">Total: {totalHours.toFixed(1)} hours</span>
                        <button onClick={handleSubmit} disabled={loading || totalHours === 0} className="px-6 py-2 bg-primary-600 text-white font-semibold rounded-md hover:bg-primary-700 disabled:bg-gray-400">
                           {loading ? 'Submitting...' : 'Submit Timesheet'}
                        </button>
                    </div>
                </div>
            </div>
             <div className="bg-white rounded-lg shadow-sm">
                <div className="p-4 border-b">
                    <h2 className="text-lg font-semibold text-gray-800">Submitted Timesheets</h2>
                </div>
                {existingTimesheets.length > 0 ? (
                    <p className="p-4 text-sm text-gray-600">You have {existingTimesheets.length} previous submissions.</p>
                ) : (
                    <p className="p-4 text-sm text-gray-600">You have no past timesheet submissions.</p>
                )}
             </div>
        </div>
    );
};
